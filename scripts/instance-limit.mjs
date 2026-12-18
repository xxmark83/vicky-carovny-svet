// Three r180 assumes a 64 KiB uniform block for up to 1000 matrices.
// WebGL2 guarantees only 16 KiB. Choose Three's existing vertex attribute
// path for batches over 256 on this backend, including the portable build.
export function instanceLimit(){
 return {
  name:'vikousek-webgl-instance-limit',enforce:'pre',
  transform(code,id){
   if(!/\/three\/build\/three\.webgpu\.js$/.test(id.split('?')[0]))return;
   const check='if ( count <= 1000 ) {';
   if(code.split(check).length!==2)throw new Error('Review Three InstanceNode uniform limits after upgrading Three.');
   // r180 caches a sampled binding across material replacements. Its
   // dispose listener clears the sampler on an avatar or world change.
   // Refresh it from the current texture node before first use, just as
   // Three does on every subsequent update.
   const bind='this.textures.updateTexture( binding.texture );';
   if(code.split(bind).length!==2)throw new Error('Review Three sampled texture bindings after upgrading Three.');
   const refreshed=code.replace(bind,'if ( binding.texture == null && binding.textureNode?.value ) binding.update(); '+bind);
   return {code:refreshed.replace(check,'if ( count <= ( builder.renderer.backend.isWebGPUBackend ? 1000 : 256 ) ) {'),map:null};
  }
 };
}
