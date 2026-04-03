<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Loader from './Loader.svelte';

  export let variant: 'primary' | 'secondary' | 'ghost' = 'primary';
  export let size: 'sm' | 'md' | 'lg' = 'md';
  export let disabled: boolean = false;
  export let loading: boolean = false;
  export let fullWidth: boolean = false;
  export let type: 'button' | 'submit' = 'button';

  const dispatch = createEventDispatcher();

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const variantClasses = {
    primary: 'bg-accent text-white hover:bg-accent-hover active:bg-accent-active focus:ring-accent',
    secondary: 'bg-dark-700 text-dark-200 hover:bg-dark-600 active:bg-dark-800 focus:ring-dark-500',
    ghost: 'bg-transparent text-dark-300 hover:bg-dark-800 hover:text-dark-100 focus:ring-dark-500',
  };

  function handleClick(event: MouseEvent) {
    if (!disabled && !loading) {
      dispatch('click', event);
    }
  }
</script>

<button
  {type}
  class="inline-flex items-center justify-center gap-2 rounded-lg font-medium
         transition-all duration-200
         focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-900
         disabled:opacity-50 disabled:cursor-not-allowed
         {sizeClasses[size]}
         {variantClasses[variant]}
         {fullWidth ? 'w-full' : ''}"
  disabled={disabled || loading}
  on:click={handleClick}
>
  {#if loading}
    <Loader size="sm" />
  {/if}
  <slot />
</button>