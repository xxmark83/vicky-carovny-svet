// Local AST checks for the production entry points. No GPU is required.
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const files=['.','webgpu'].flatMap(dir=>readdirSync(dir).filter(name=>/\.tsx?$/.test(name)&&!name.endsWith('.test.ts')).map(name=>dir+'/'+name));
const submissions=[];
for(const file of files){
 const ast=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 function walk(node){
  if(ts.isImportDeclaration(node))assert.doesNotMatch(node.moduleSpecifier.getText(),/\/qa\//,file);
  if(ts.isCallExpression(node)){
   const fn=node.expression.getText(ast);
   const at=file+'#'+(ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+1);
   if(/\brequestAnimationFrame$/.test(fn))assert.equal(file,'./App.tsx','Check animation loop ownership at '+at);
   assert.doesNotMatch(fn,/\.setAnimationLoop$/,at);
   if(/\.render(?:Async)?$/.test(fn)&&!file.endsWith('/main.tsx')){
    assert.equal(file,'./CinematicFinish.tsx','Additional render owner at '+at);
    assert.ok(ts.isExpressionStatement(node.parent)&&ts.isIfStatement(node.parent.parent),
     'The chain and direct draw must be alternate branches at '+at);
    submissions.push(node.parent.parent);
   }
  }
  ts.forEachChild(node,walk);
 }
 walk(ast);
}
assert.equal(submissions.length,2);
assert.ok(submissions[0]===submissions[1]&&submissions[0].elseStatement,'Require one exclusive draw path');
for(const name of readdirSync('qa').filter(f=>/\.(mjs|tsx?)$/.test(f))){
 const source=ts.createSourceFile(name,readFileSync('qa/'+name,'utf8'),ts.ScriptTarget.Latest);
 for(const d of source.parseDiagnostics)assert.fail(name+' '+d.messageText);
}
console.log('Checked',files.length,'production modules, render ownership and QA script syntax.');
