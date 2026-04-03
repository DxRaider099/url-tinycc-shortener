import Options from './Options.svelte';
import '../app.css';

const app = new Options({
  target: document.getElementById('app')!,
});

export default app;