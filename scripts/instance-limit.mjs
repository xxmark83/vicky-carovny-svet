// r180 reuses one shadow override per light. Switching alphaTest on/off
// increments the material version for every caster, forcing shader cache
// key rebuilds even when nothing changed. Keep a second override for cutouts.
// No changes to the light, map, draw order or per-caster alpha threshold.
export function splitShadowOverrides(source){
 const change=(needle,to)=>{
  if(source.split(needle).length!==2)throw new Error('Review Three shadow override changes after upgrading Three.');
  source=source.replace(needle,to);
 };
 change('const getShadowMaterial = ( light ) => {',
  'const cutoutShadows = new WeakMap(); const getShadowMaterial = ( light, library = shadowMaterialLib ) => {');
 change('shadowMaterialLib.get( light )','library.get( light )');
 change('shadowMaterialLib.set( light, material )','library.set( light, material )');
 change('const getShadowRenderObjectFunction = ( renderer, shadow, shadowType, useVelocity ) => {',
  'const getShadowRenderObjectFunction = ( renderer, shadow, shadowType, useVelocity, directionalLight ) => {');
 change('getShadowRenderObjectFunction( renderer, shadow, shadowType, useVelocity )',
  'getShadowRenderObjectFunction( renderer, shadow, shadowType, useVelocity, light.isDirectionalLight ? light : null )');
 const first='object.onBeforeShadow( renderer, object, _camera, shadow.camera, geometry, scene.overrideMaterial, group );';
 const last='object.onAfterShadow( renderer, object, _camera, shadow.camera, geometry, scene.overrideMaterial, group );';
 change(first,`const savedOverride = scene.overrideMaterial;
    if ( material.alphaTest > 0 && directionalLight ) {
     scene.overrideMaterial = getShadowMaterial( directionalLight, cutoutShadows );
    }
    try { ${first}`);
 change(last,`${last}
    } finally { scene.overrideMaterial = savedOverride; }`);
 return source;
}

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
   const refreshed=splitShadowOverrides(code).replace(bind,'if ( binding.texture == null && binding.textureNode?.value ) binding.update(); '+bind);
   return {code:refreshed.replace(check,'if ( count <= ( builder.renderer.backend.isWebGPUBackend ? 1000 : 256 ) ) {'),map:null};
  }
 };
}
