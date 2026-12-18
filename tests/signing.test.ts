import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { applySigning } = require('../plugins/withReleaseSigning.js') as { applySigning: (g: string) => string };

const TEMPLATE = `
android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}`;

test('release builds are signed with the key from environment variables', () => {
  const out = applySigning(TEMPLATE);
  assert.match(out, /release \{\s*if \(System.getenv\("SPARK_KEYSTORE_PATH"\)\)/);
  assert.match(out, /storePassword System.getenv\("SPARK_KEYSTORE_PASSWORD"\)/);
  // debug build type untouched, release build type switched
  const buildTypes = out.slice(out.indexOf('buildTypes'));
  assert.match(buildTypes, /debug \{\s*signingConfig signingConfigs.debug/);
  assert.match(buildTypes, /release \{\s*signingConfig System.getenv\("SPARK_KEYSTORE_PATH"\) \? signingConfigs.release : signingConfigs.debug/);
});

test('applying the plugin twice changes nothing', () => {
  const once = applySigning(TEMPLATE);
  assert.equal(applySigning(once), once);
});

test('the plugin refuses to silently do nothing on an unexpected file', () => {
  assert.throws(() => applySigning('android { }'));
});
