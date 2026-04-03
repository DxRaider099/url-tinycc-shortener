<script lang="ts">
  import { onMount } from 'svelte';
  import Button from '../components/Button.svelte';
  import Input from '../components/Input.svelte';
  import Toast from '../components/Toast.svelte';
  import Loader from '../components/Loader.svelte';
  import Icon from '../components/Icon.svelte';
  import type { ToastMessage, UserCredentials } from '../lib/types';
  import {
    checkCredentials,
    shortenCurrentTabUrl,
    getCurrentTabUrl,
    saveCredentials,
    getCredentials,
    clearCredentials,
  } from '../lib/messages';

  // États
  let isLoading = true;
  let hasCredentials = false;
  let currentUrl = '';
  let shortUrl = '';
  let customAlias = '';
  let isShortening = false;
  let isSavingCredentials = false;
  let showSettings = false;
  let copied = false;
  let toasts: ToastMessage[] = [];

  // Formulaire credentials
  let username = '';
  let apiKey = '';
  let credentialsError = '';

  // Initialisation
  onMount(async () => {
    await init();
  });

  async function init() {
    isLoading = true;
    try {
      // Vérifier les credentials
      const credentialsResponse = await checkCredentials();
      hasCredentials = credentialsResponse.success && credentialsResponse.data === true;

      // Récupérer l'URL actuelle
      const urlResponse = await getCurrentTabUrl();
      if (urlResponse.success && urlResponse.data) {
        currentUrl = urlResponse.data;
      }

      // Charger les credentials existants pour l'affichage
      if (hasCredentials) {
        const existingCreds = await getCredentials();
        if (existingCreds.success && existingCreds.data) {
          username = existingCreds.data.username;
          apiKey = existingCreds.data.apiKey;
        }
      }
    } catch (error) {
      showToast('error', 'Erreur lors de l\'initialisation');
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

  async function handleShortenRandom() {
    if (!currentUrl || isShortening) return;

    isShortening = true;
    shortUrl = '';

    try {
      const response = await shortenCurrentTabUrl();

      if (response.success && response.data) {
        shortUrl = response.data;
        showToast('success', 'URL raccourcie avec succès!');
      } else {
        showToast('error', response.error || 'Erreur lors du raccourcissement');
      }
    } catch (error) {
      showToast('error', 'Erreur de communication');
    } finally {
      isShortening = false;
    }
  }

  async function handleShortenCustom() {
    if (!currentUrl || isShortening || !customAlias.trim()) return;

    isShortening = true;
    shortUrl = '';

    try {
      const response = await shortenCurrentTabUrl(customAlias.trim());

      if (response.success && response.data) {
        shortUrl = response.data;
        customAlias = '';
        showToast('success', 'URL personnalisée créée!');
      } else {
        showToast('error', response.error || 'Erreur lors du raccourcissement');
      }
    } catch (error) {
      showToast('error', 'Erreur de communication');
    } finally {
      isShortening = false;
    }
  }

  async function handleSaveCredentials() {
    if (!username.trim() || !apiKey.trim()) {
      credentialsError = 'Tous les champs sont requis';
      return;
    }

    isSavingCredentials = true;
    credentialsError = '';

    try {
      const response = await saveCredentials({
        username: username.trim(),
        apiKey: apiKey.trim(),
      });

      if (response.success) {
        hasCredentials = true;
        showSettings = false;
        showToast('success', 'Identifiants sauvegardés!');
      } else {
        credentialsError = response.error || 'Erreur lors de la sauvegarde';
      }
    } catch (error) {
      credentialsError = 'Erreur de communication';
    } finally {
      isSavingCredentials = false;
    }
  }

  async function handleClearCredentials() {
    try {
      await clearCredentials();
      hasCredentials = false;
      username = '';
      apiKey = '';
      showToast('info', 'Identifiants supprimés');
    } catch (error) {
      showToast('error', 'Erreur lors de la suppression');
    }
  }

  async function copyToClipboard() {
    if (!shortUrl) return;

    try {
      await navigator.clipboard.writeText(shortUrl);
      copied = true;
      showToast('success', 'Copié dans le presse-papiers!');
      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch (error) {
      showToast('error', 'Impossible de copier');
    }
  }

  function openShortUrl() {
    if (shortUrl) {
      chrome.tabs.create({ url: shortUrl });
    }
  }

  function truncateUrl(url: string, maxLength: number = 40): string {
    if (url.length <= maxLength) return url;
    return url.slice(0, maxLength - 3) + '...';
  }
</script>

<div class="w-[380px] min-h-[400px] bg-dark-900 text-dark-100">
  <!-- Header -->
  <header class="flex items-center justify-between px-4 py-3 border-b border-dark-700">
    <div class="flex items-center gap-2">
      <div class="p-1.5 bg-accent/20 rounded-lg">
        <Icon name="link" size={20} />
      </div>
      <h1 class="text-lg font-semibold text-gradient">TinyCC</h1>
    </div>
    <button
      type="button"
      class="p-2 rounded-lg hover:bg-dark-800 transition-colors"
      on:click={() => (showSettings = !showSettings)}
      title="Paramètres"
    >
      <Icon name="settings" size={20} />
    </button>
  </header>

  <!-- Contenu principal -->
  <main class="p-4">
    {#if isLoading}
      <div class="flex items-center justify-center py-12">
        <Loader size="lg" />
      </div>
    {:else if showSettings || !hasCredentials}
      <!-- Formulaire de configuration -->
      <div class="space-y-4 animate-fade-in">
        <div class="text-center mb-6">
          <h2 class="text-lg font-semibold mb-2">Configuration TinyCC</h2>
          <p class="text-sm text-dark-400">
            Entrez vos identifiants TinyCC pour raccourcir vos URLs
          </p>
        </div>

        <Input
          bind:value={username}
          label="Nom d'utilisateur"
          placeholder="Votre nom d'utilisateur TinyCC"
          required
        >
          <Icon name="user" size={18} slot="prefix" />
        </Input>

        <Input
          bind:value={apiKey}
          type="password"
          label="Clé API"
          placeholder="Votre clé API TinyCC"
          autocomplete="off"
          required
        >
          <Icon name="key" size={18} slot="prefix" />
        </Input>

        {#if credentialsError}
          <p class="text-sm text-error">{credentialsError}</p>
        {/if}

        <div class="pt-2 space-y-2">
          <Button
            variant="primary"
            fullWidth
            loading={isSavingCredentials}
            on:click={handleSaveCredentials}
          >
            Sauvegarder les identifiants
          </Button>

          {#if hasCredentials}
            <Button
              variant="ghost"
              fullWidth
              on:click={() => (showSettings = false)}
            >
              Annuler
            </Button>
          {/if}
        </div>

        {#if hasCredentials}
          <div class="pt-4 border-t border-dark-700">
            <Button
              variant="ghost"
              fullWidth
              on:click={handleClearCredentials}
            >
              <Icon name="trash" size={16} />
              Supprimer les identifiants
            </Button>
          </div>
        {/if}

        <div class="pt-4 text-center">
          <a
            href="https://tiny.cc/my/profile"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 text-sm text-accent hover:text-accent-hover transition-colors"
          >
            Obtenir une clé API
            <Icon name="external" size={14} />
          </a>
        </div>
      </div>
    {:else}
      <!-- Interface principale -->
      <div class="space-y-5 animate-fade-in">
        <!-- URL actuelle -->
        <div class="card">
          <p class="text-xs text-dark-400 mb-1">URL actuelle</p>
          {#if currentUrl}
            <p class="text-sm text-dark-200 break-all" title={currentUrl}>
              {truncateUrl(currentUrl, 50)}
            </p>
          {:else}
            <p class="text-sm text-dark-500 italic">
              Cette page ne peut pas être raccourcie
            </p>
          {/if}
        </div>

        <!-- Options de raccourcissement -->
        {#if currentUrl}
          <div class="space-y-3">
            <!-- Option 1: Raccourci aléatoire -->
            <div class="card">
              <h3 class="font-medium mb-3 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center">
                  1
                </span>
                Raccourci rapide
              </h3>
              <p class="text-xs text-dark-400 mb-3">
                Génère un alias aléatoire de 8 caractères
              </p>
              <Button
                variant="primary"
                fullWidth
                loading={isShortening}
                on:click={handleShortenRandom}
              >
                <Icon name="link" size={16} />
                Raccourcir (tiny.cc/xxxxxxxx)
              </Button>
            </div>

            <!-- Option 2: Raccourci personnalisé -->
            <div class="card">
              <h3 class="font-medium mb-3 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center">
                  2
                </span>
                Raccourci personnalisé
              </h3>
              <p class="text-xs text-dark-400 mb-3">
                Choisissez votre propre alias
              </p>
              <div class="flex gap-2">
                <div class="flex-1">
                  <div class="relative">
                    <span class="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500 text-sm">
                      tiny.cc/
                    </span>
                    <input
                      type="text"
                      bind:value={customAlias}
                      placeholder="mon-alias"
                      class="w-full pl-[70px] pr-3 py-2.5 bg-dark-800 border border-dark-600 rounded-lg
                             text-dark-100 placeholder-dark-500 text-sm
                             focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                      on:keydown={(e) => e.key === 'Enter' && handleShortenCustom()}
                    />
                  </div>
                </div>
                <Button
                  variant="primary"
                  loading={isShortening}
                  disabled={!customAlias.trim()}
                  on:click={handleShortenCustom}
                >
                  <Icon name="link" size={16} />
                </Button>
              </div>
            </div>
          </div>
        {/if}

        <!-- Résultat -->
        {#if shortUrl}
          <div class="card bg-success/10 border-success/30 animate-slide-up">
            <p class="text-xs text-success mb-2 font-medium">URL raccourcie</p>
            <div class="flex items-center gap-2">
              <input
                type="text"
                value={shortUrl}
                readonly
                class="flex-1 px-3 py-2 bg-dark-800/50 border border-dark-600 rounded-lg
                       text-dark-100 text-sm cursor-text"
              />
              <button
                type="button"
                class="p-2 rounded-lg bg-dark-700 hover:bg-dark-600 transition-colors"
                on:click={copyToClipboard}
                title="Copier"
              >
                <Icon name={copied ? 'check' : 'copy'} size={18} />
              </button>
              <button
                type="button"
                class="p-2 rounded-lg bg-dark-700 hover:bg-dark-600 transition-colors"
                on:click={openShortUrl}
                title="Ouvrir"
              >
                <Icon name="external" size={18} />
              </button>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </main>

  <!-- Toasts -->
  {#if toasts.length > 0}
    <div class="fixed bottom-4 right-4 left-4 space-y-2 z-50">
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