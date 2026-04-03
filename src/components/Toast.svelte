<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import type { ToastType } from '../lib/types';
  import Icon from './Icon.svelte';

  export let type: ToastType = 'info';
  export let message: string;
  export let duration: number = 4000;

  const dispatch = createEventDispatcher();

  const typeStyles = {
    success: 'bg-success/20 border-success/30 text-success',
    error: 'bg-error/20 border-error/30 text-error',
    warning: 'bg-warning/20 border-warning/30 text-warning',
    info: 'bg-accent/20 border-accent/30 text-accent',
  };

  const typeIcons = {
    success: 'check',
    error: 'x',
    warning: 'alert',
    info: 'info',
  } as const;

  onMount(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        dispatch('close');
      }, duration);
      return () => clearTimeout(timer);
    }
  });

  function handleClose() {
    dispatch('close');
  }
</script>

<div
  class="flex items-start gap-3 px-4 py-3 rounded-lg border animate-slide-up
         {typeStyles[type]}"
  role="alert"
>
  <Icon name={typeIcons[type]} size={18} />
  
  <p class="flex-1 text-sm font-medium">{message}</p>
  
  <button
    type="button"
    class="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity"
    on:click={handleClose}
  >
    <Icon name="x" size={16} />
  </button>
</div>