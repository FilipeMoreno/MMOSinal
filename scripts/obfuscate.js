// scripts/obfuscate.js
const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require('fs');
const path = require('path');

// (As suas opções de ofuscação permanecem as mesmas)
const obfuscationOptions = {
  compact: true,
  controlFlowFlattening: true,
  // ... (mantenha as suas outras opções)
  selfDefending: true,
  disableConsoleOutput: true,
};

function obfuscateDirectory(directory) {
  if (!fs.existsSync(directory)) {
    console.error(`❌ Diretório de ofuscação não encontrado: ${directory}`);
    return;
  }
  console.log(`Ofuscando diretório: ${directory}`);
  const items = fs.readdirSync(directory);
  for (const item of items) {
    const itemPath = path.join(directory, item);
    const stats = fs.statSync(itemPath);
    if (stats.isDirectory()) {
      obfuscateDirectory(itemPath);
    } else if (stats.isFile() && path.extname(itemPath) === '.js') {
      try {
        const originalCode = fs.readFileSync(itemPath, 'utf8');
        if (path.basename(itemPath) !== 'obfuscate.js') {
            const obfuscatedCode = JavaScriptObfuscator.obfuscate(originalCode, obfuscationOptions).getObfuscatedCode();
            fs.writeFileSync(itemPath, obfuscatedCode, 'utf8');
            console.log(`✅ Ofuscado: ${itemPath}`);
        }
      } catch (error) {
        console.error(`❌ Erro ao ofuscar o ficheiro ${itemPath}:`, error);
      }
    }
  }
}

/**
 * Ponto de entrada do script.
 */
exports.default = function (context) {
  console.log('--- 🚀 Iniciando ofuscação do código após o empacotamento ---');
  const unpackedDir = path.join(context.appOutDir, 'resources', 'app.asar.unpacked');

  console.log(`🎯 Diretório de destino para ofuscação: ${unpackedDir}`);

  // Verifica se o diretório 'app.asar.unpacked' existe
  if (!fs.existsSync(unpackedDir)) {
    console.error(`❌ ERRO CRÍTICO: O diretório 'app.asar.unpacked' não foi encontrado.`);
    console.error("👉 Verifique se a configuração 'asarUnpack' no seu package.json está correta.");
    console.log('--- ✨ Ofuscação não executada ---');
    return;
  }
  
  // Ofusca o diretório inteiro. Isto irá apanhar tanto o 'dist-main' como o 'dist-renderer'.
  obfuscateDirectory(unpackedDir);

  console.log('--- ✨ Ofuscação concluída ---');
};