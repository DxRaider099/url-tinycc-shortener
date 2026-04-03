<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  export let value: string = '';
  export let type: 'text' | 'password' | 'email' | 'url' = 'text';
  export let placeholder: string = '';
  export let label: string = '';
  export let error: string = '';
  export let disabled: boolean = false;
  export let required: boolean = false;
  export let autocomplete: string = 'off';
  export let id: string = `input-${Math.random().toString(36).slice(2)}`;

  const dispatch = createEventDispatcher();

  function handleInput(event: Event) {
    const target = event.target as HTMLInputElement;
    value = target.value;
    dispatch('input', value);
  }

  function handleBlur() {
    dispatch('blur', value);
  }

  function handleFocus() {
    dispatch('focus', value);
  }
</script>

<div class="w-full">
  {#if label}
    <label
      for={id}
      class="block mb-2 text-sm font-medium text-dark-200"
    >
      {label}
      {#if required}
        <span class="text-error">*</span>
      {/if}
    </label>
  {/if}
  
  <input
    {id}
    {type}
    {placeholder}
    {disabled}
    {required}
    {autocomplete}
    {value}
    on:input={handleInput}
    on:blur={handleBlur}
    on:focus={handleFocus}
    class="w-full px-4 py-3 bg-dark-800 border rounded-lg
           text-dark-100 placeholder-dark-500
           focus:outline-none focus:ring-2 focus:border-transparent
           transition-all duration-200
           disabled:opacity-50 disabled:cursor-not-allowed
           {error ? 'border-error focus:ring-error' : 'border-dark-600 focus:ring-accent'}"
  />
  
  {#if error}
    <p class="mt-1.5 text-sm text-error">{error}</p>
  {/if}
</div>