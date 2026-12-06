import { appendFileSync, readFileSync } from 'node:fs';

const builds = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!Array.isArray(builds) || builds.length !== 2) {
  throw new Error('A pipeline precisa de um build iOS e um Android.');
}

const findBuild = (platform) => {
  const build = builds.find((candidate) => candidate.platform?.toLowerCase() === platform);
  if (!build || build.status?.toLowerCase() !== 'finished' || !/^[a-f0-9-]{36}$/i.test(build.id ?? '')) {
    throw new Error(`Build ${platform} não concluído ou com ID inválido.`);
  }
  return build;
};

const android = findBuild('android');
const ios = findBuild('ios');
if (!/^[1-9]\d*$/.test(android.appBuildVersion ?? '') ||
    !/^\d+(\.\d+){0,2}$/.test(ios.appBuildVersion ?? '') ||
    !/^\d+\.\d+(\.\d+)?$/.test(ios.appVersion ?? '')) {
  throw new Error('O EAS não retornou números de versão válidos para os dois builds.');
}

const outputs = {
  android_id: android.id,
  android_version: android.appBuildVersion,
  ios_id: ios.id,
  ios_version: ios.appVersion,
  ios_build_number: ios.appBuildVersion,
};
appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`).join(''));
