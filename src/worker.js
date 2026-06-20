import { pipeline, env } from '@xenova/transformers';

// Skip local model check since we are fetching from HF initially.
// The browser will cache them automatically via Cache API for offline usage.
env.allowLocalModels = false;
env.useBrowserCache = true;

class TranslationPipelines {
  static task = 'translation';
  static instances = {};

  static async getInstance(progress_callback = null, model_name) {
    if (!this.instances[model_name]) {
      this.instances[model_name] = pipeline(this.task, model_name, { progress_callback });
    }
    return this.instances[model_name];
  }
}

self.addEventListener('message', async (event) => {
  const { text, source, target } = event.data;
  
  const model_name = source === 'de' ? 'Xenova/opus-mt-de-fr' : 'Xenova/opus-mt-fr-de';

  try {
    // Retrieve the translation pipeline. When called for the first time,
    // this will load the pipeline and save it for future use.
    let translator = await TranslationPipelines.getInstance(x => {
        // Pass the progress callback to the main thread to show a progress bar.
        self.postMessage(x);
    }, model_name);

    // Perform the translation
    let output = await translator(text, {
      max_new_tokens: 512
    });

    // Send the output back to the main thread
    self.postMessage({
        status: 'complete',
        output: output,
    });
  } catch (error) {
    self.postMessage({
        status: 'error',
        error: error.message
    });
  }
});
