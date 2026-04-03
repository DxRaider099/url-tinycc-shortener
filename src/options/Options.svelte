<script lang="ts">
  import { onMount } from 'svelte';
  import Button from '../components/Button.svelte';
  import Input from '../components/Input.svelte';
  import Toast from '../components/Toast.svelte';
  import Loader from '../components/Loader.svelte';
  import Icon from '../components/Icon.svelte';
  import type { ToastMessage, ShortenHistoryItem } from '../lib/types';
  import { storage } from '../lib/storage';

  // États
  let isLoading = true;
  let isSaving = false;
  let username = '';
  let apiKey = '';
  let history: ShortenHistoryItem[] = [];
  let toasts: ToastMessage[] = [];

  onMount(async () => {
    await loadData();
  });

  async function loadData() {
    isLoading = true;
    try {
      const credentials = await storage.getCredentials();
      if (credentials) {
        username = credentials.username;
        apiKey = credentials.apiKey;
      }
      history = await storage.getHistory();
    } catch (error) {
      showToast('error', 'Erreur lors du chargement');
    } finally {
      isLoading = false;
    }
  }

  function showToast(type: ToastMessage['type'], message: string) {
    const id = Math.random().toString(36).slice(2);
    toasts = [...toasts, { id, type, message }];
  }

  function removeToast(id: string) {
    toasts = toasts.filter((t) => t.id !== id);
  }

  async function handleSave() {
    if (!username.trim() || !apiKey.trim()) {
      showToast('error', 'Tous les champs sont requis');
      return;
    }

    isSaving = true;
    try {
      const saved = await storage.saveCredentials({
        username: username.trim(),
        apiKey: apiKey.trim(),
      });

      if (saved) {
        showToast('success', 'Identifiants sauvegardés');
      } else {
        showToast('error', 'Erreur lors de la sauvegarde');
      }
    } catch (error) {
      showToast('error', 'Erreur lors de la sauvegarde');
    } finally {
      isSaving = false;
    }
  }

  async function handleClearCredentials() {
    if (confirm('Êtes-vous sûr de vouloir supprimer vos identifiants?')) {
      await storage.clearCredentials();
      username = '';
      apiKey = '';
      showToast('info', 'Identifiants supprimés');
    }
  }

  async function handleClearHistory() {
    if (confirm('Êtes-vous sûr de vouloir effacer l\'historique?')) {
      await storage.clearHistory();
      history = [];
      showToast('info', 'Historique effacé');
    }
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('success', 'Copié!');
    } catch {
      showToast('error', 'Impossible de copier');
    }
  }

  function formatDate(timestamp: number): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  }

  function truncateUrl(url: string, maxLength: number = 50): string {
    if (url.length <= maxLength) return url;
    return url.slice(0, maxLength - 3) + '...';
  }
</script>

<div class="min-h-screen bg-dark-900 text-dark-100">
  <div class="max-w-3xl mx-auto p-8">
    <!-- Header -->
    <header class="mb-8">
      <div class="flex items-center gap-3 mb-2">
        <div class="p-2 bg-accent/20 rounded-xl">
          <Icon name="link" size={28} />
        </div>
        <h1 class="text-2xl font-bold text-gradient">TinyCC URL Shortener</h1>
      </div>
      <p class="text-dark-400">Paramètres et historique</p>
    </header>

    {#if isLoading}
      <div class="flex items-center justify-center py-20">
        <Loader size="lg" />
      </div>
    {:else}
      <div class="space-y-8">
        <!-- Section Identifiants -->
        <section class="card">
          <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <Icon name="key" size={20} />
            Identifiants TinyCC
          </h2>

          <div class="grid gap-4 md:grid-cols-2">
            <Input
              bind:value={username}
              label="Nom d'utilisateur"
              placeholder="Votre nom d'utilisateur"
            />
            <Input
              bind:value={apiKey}
              type="password"
              label="Clé API"
              placeholder="Votre clé API"
            />
          </div>

          <div class="flex flex-wrap gap-3 mt-6">
            <Button
              variant="primary"
              loading={isSaving}
              on:click={handleSave}
            >
              <Icon name="check" size={16} />
              Sauvegarder
            </Button>
            <Button
              variant="ghost"
              on:click={handleClearCredentials}
            >
              <Icon name="trash" size={16} />
              Supprimer
            </Button>
            <a
              href="https://tiny.cc/my/profile"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-4 py-2 text-sm text-accent hover:text-accent-hover transition-colors"
            >
              Obtenir une clé API
              <Icon name="external" size={14} />
            </a>
          </div>
        </section>

        <!-- Section Historique -->
        <section class="card">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold flex items-center gap-2">
              <Icon name="refresh" size={20} />
              Historique ({history.length})
            </h2>
            {#if history.length > 0}
              <Button
                variant="ghost"
                size="sm"
                on:click={handleClearHistory}
              >
                <Icon name="trash" size={14} />
                Effacer
              </Button>
            {/if}
          </div>

          {#if history.length === 0}
            <p class="text-dark-500 text-center py-8">
              Aucun raccourci dans l'historique
            </p>
          {:else}
            <div class="space-y-2 max-h-[400px] overflow-y-auto">
              {#each history as item (item.createdAt)}
                <div class="flex items-center gap-3 p-3 bg-dark-900 rounded-lg group">
                  <div class="flex-1 min-w-0">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-accent hover:text-accent-hover font-medium block truncate"
                    >
                      {item.shortUrl}
                    </a>
                    <p class="text-xs text-dark-500 truncate" title={item.longUrl}>
                      {truncateUrl(item.longUrl)}
                    </p>
                  </div>
                  <div class="text-right flex-shrink-0">
                    <p class="text-xs text-dark-500">
                      {formatDate(item.createdAt)}
                    </p>
                    {#if item.customAlias}
                      <span class="badge badge-success text-xs">
                        Personnalisé
                      </span>
                    {/if}
                  </div>
                  <button
                    type="button"
                    class="p-2 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-dark-700 transition-all"
                    on:click={() => copyToClipboard(item.shortUrl)}
                    title="Copier"
                  >
                    <Icon name="copy" size={16} />
                  </button>
                </div>
              {/each}
            </div>
          {/if}
        </section>

        <!-- Section À propos -->
        <section class="card">
          <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <Icon name="info" size={20} />
            À propos
          </h2>
          <div class="text-sm text-dark-400 space-y-2">
            <p>
              <strong class="text-dark-200">TinyCC URL Shortener</strong> - Version 1.0.0
            </p>
            <p>
              Cette extension permet de raccourcir facilement les URLs via le service TinyCC.
            </p>
            <div class="pt-4 flex flex-wrap gap-4">
              <a
                href="https://tiny.cc"
                target="_blank"
                rel="noopener noreferrer"
                class="text-accent hover:text-accent-hover flex items-center gap-1"
              >
                Site TinyCC
                <Icon name="external" size={14} />
              </a>
              <a
                href="https://tiny.cc/tiny/api-docs-v3"
                target="_blank"
                rel="noopener noreferrer"
                class="text-accent hover:text-accent-hover flex items-center gap-1"
              >
                Documentation API
                <Icon name="external" size={14} />
              </a>
            </div>
          </div>
        </section>
      </div>
    {/if}
  </div>

  <!-- Toasts -->
  {#if toasts.length > 0}
    <div class="fixed bottom-4 right-4 space-y-2 z-50 max-w-sm">
      {#each toasts as toast (toast.id)}
        <Toast
          type={toast.type}
          message={toast.message}
          on:close={() => removeToast(toast.id)}
        />
      {/each}
    </div>
  {/if}
</div>