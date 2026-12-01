package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"chloropos/internal/app"
	"chloropos/internal/platform/config"
	"chloropos/internal/platform/database"
	"chloropos/migrations"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	if cfg.Env == "production" {
		slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	}

	// Cancelled on Ctrl+C or SIGTERM; every long-lived piece below hangs off this context.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL, cfg.DBMaxConns, cfg.DBMinConns)
	if err != nil {
		return err
	}
	defer pool.Close()

	// Use the unpooled/direct URL for migrations when provided (e.g. Neon DATABASE_URL_UNPOOLED),
	// because Migrate holds a session-level pg_advisory_lock that is unsafe on PgBouncer transaction pooling.
	if migURL := cfg.MigrationDatabaseURL(); migURL != cfg.DatabaseURL {
		migPool, err := database.NewPool(ctx, migURL, 1, 0)
		if err != nil {
			return fmt.Errorf("migration database: %w", err)
		}
		err = database.Migrate(ctx, migPool, migrations.FS)
		migPool.Close()
		if err != nil {
			return err
		}
	} else if err := database.Migrate(ctx, pool, migrations.FS); err != nil {
		return err
	}

	handler, err := app.New(ctx, cfg, pool)
	if err != nil {
		return err
	}

	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      35 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 16,
	}

	errCh := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", cfg.HTTPAddr, "env", cfg.Env, "api_only", cfg.StaticDir == "")
		errCh <- srv.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
	case <-ctx.Done():
		slog.Info("shutting down")
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return srv.Shutdown(shutdownCtx)
}
