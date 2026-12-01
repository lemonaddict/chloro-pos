<script>
  import { onMount } from 'svelte';
  import { session, logoutFlow, restoreSession, cancelSignOut, confirmSignOut } from './lib/session.svelte.js';
  import { loadSettings, settings } from './lib/settings.svelte.js';
  import { router } from './lib/router.svelte.js';
  import AppShell from './components/AppShell.svelte';
  import Dialog from './components/Dialog.svelte';
  import Icon from './components/Icon.svelte';
  import Login from './routes/Login.svelte';
  import Cashier from './routes/Cashier.svelte';
  import Inventory from './routes/Inventory.svelte';
  import Dashboard from './routes/Dashboard.svelte';
  import Users from './routes/Users.svelte';
  import Cashiers from './routes/Cashiers.svelte';
  import Settings from './routes/Settings.svelte';

  const routes = {
    '/': Cashier,
    '/stok': Inventory,
    '/ringkasan': Dashboard,
    '/akun-kasir': Cashiers,
    '/pengaturan': Settings,
    '/pengguna': Users,
  };
  // Who may open what. Hiding a page is only a convenience: the API enforces roles on its own.
  //   admin   the company: only the list of SOHO customers, never a shop's data
  //   owner   one shop's owner: everything of their own shop
  //   cashier a kasir seat: the till and nothing else
  const access = {
    '/': ['owner', 'cashier'],
    '/stok': ['owner'],
    '/ringkasan': ['owner'],
    '/akun-kasir': ['owner'],
    '/pengaturan': ['owner'],
    '/pengguna': ['admin'],
  };
  const home = { admin: '/pengguna', owner: '/', cashier: '/' };

  // The theme is applied before anything renders (see main.js), so only the session is restored here.
  onMount(restoreSession);

  // Receipts and the cart need the shop's profile and tax rules as soon as someone from a shop is signed in.
  $effect(() => {
    if (session.user && session.user.role !== 'admin') loadSettings();
  });

  // Hold the "Memuat…" screen until we know who is signed in AND, for a shop account, the shop's
  // profile: the menu, the "lengkapi profil" banner and receipts all depend on it, so the shell
  // appears once, finished, instead of jumping when the profile arrives.
  const booting = $derived(!session.ready || (!!session.user && session.user.role !== 'admin' && !settings.loaded));

  const role = $derived(session.user?.role);
  const allowed = $derived(access[router.path]?.includes(role) ?? false);
  const Page = $derived(allowed ? routes[router.path] : routes[home[role] ?? '/']);
</script>

{#if booting}
  <div class="grid min-h-dvh place-items-center text-muted" role="status">Memuat…</div>
{:else if !session.user}
  <Login />
{:else}
  <AppShell>
    <Page />
  </AppShell>
{/if}

<!-- Konfirmasi keluar -->
<Dialog bind:open={logoutFlow.confirmOpen} label="Konfirmasi keluar">
  <div class="space-y-5 p-6 text-center">
    <div class="mx-auto grid size-14 place-items-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
      <Icon name="logout" class="size-7" />
    </div>
    <div class="space-y-1.5">
      <h2 class="text-xl font-semibold">Keluar dari ChloroPOS?</h2>
      <p class="text-muted">Apakah Anda yakin ingin keluar?</p>
    </div>
    <div class="flex gap-3">
      <button type="button" class="btn btn-quiet flex-1" onclick={cancelSignOut} disabled={logoutFlow.busy}>Batal</button>
      <button type="button" class="btn btn-primary flex-1" onclick={confirmSignOut} disabled={logoutFlow.busy}>
        {logoutFlow.busy ? 'Keluar…' : 'Ya, keluar'}
      </button>
    </div>
  </div>
</Dialog>

<!-- Notifikasi setelah logout -->
<Dialog bind:open={logoutFlow.signedOutNotice} label="Status keluar">
  <div class="space-y-5 p-6 text-center">
    <div class="mx-auto grid size-14 place-items-center rounded-full bg-tint text-emerald-700 dark:text-emerald-400">
      <Icon name="check" class="size-7" />
    </div>
    <div class="space-y-1.5">
      <h2 class="text-xl font-semibold">Berhasil keluar</h2>
      <p class="text-muted">Anda telah log out.</p>
    </div>
    <button type="button" class="btn btn-primary w-full" onclick={() => (logoutFlow.signedOutNotice = false)}>OK</button>
  </div>
</Dialog>
