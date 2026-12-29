const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withMainApplication,
  withDangerousMod,
} = require('@expo/config-plugins');

const DEFAULT_PACKAGE = 'com.cleanlauncher.tv';

function ensureArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function addPermission(manifest, permissionName) {
  manifest['uses-permission'] = ensureArray(manifest['uses-permission']);
  const exists = manifest['uses-permission'].some(
    (entry) => entry.$ && entry.$['android:name'] === permissionName
  );
  if (!exists) {
    manifest['uses-permission'].push({
      $: { 'android:name': permissionName },
    });
  }
}

function ensureFeature(manifest, featureName, required) {
  manifest['uses-feature'] = ensureArray(manifest['uses-feature']);
  const existing = manifest['uses-feature'].find(
    (entry) => entry.$ && entry.$['android:name'] === featureName
  );
  if (existing) {
    existing.$['android:required'] = String(required);
  } else {
    manifest['uses-feature'].push({
      $: {
        'android:name': featureName,
        'android:required': String(required),
      },
    });
  }
}

function ensureIntentCategory(intentFilter, categoryName) {
  intentFilter.category = ensureArray(intentFilter.category);
  const exists = intentFilter.category.some(
    (cat) => cat.$ && cat.$['android:name'] === categoryName
  );
  if (!exists) {
    intentFilter.category.push({
      $: { 'android:name': categoryName },
    });
  }
}

const withTvManifest = (config) =>
  withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    addPermission(manifest, 'android.permission.QUERY_ALL_PACKAGES');
    ensureFeature(manifest, 'android.software.leanback', false);
    ensureFeature(manifest, 'android.hardware.touchscreen', false);

    const applications = ensureArray(manifest.application);
    const mainApp = applications[0];
    if (!mainApp) return modConfig;

    const activities = ensureArray(mainApp.activity);
    const mainActivity =
      activities.find(
        (act) =>
          act.$ &&
          (act.$['android:name'] === '.MainActivity' ||
            String(act.$['android:name']).endsWith('.MainActivity'))
      ) || activities[0];

    if (!mainActivity) return modConfig;

    mainActivity.$['android:launchMode'] = 'singleTask';
    mainActivity.$['android:exported'] = 'true';

    mainActivity['intent-filter'] = ensureArray(mainActivity['intent-filter']);
    let mainIntentFilter = mainActivity['intent-filter'].find((filter) =>
      ensureArray(filter.action).some(
        (action) => action.$ && action.$['android:name'] === 'android.intent.action.MAIN'
      )
    );

    if (!mainIntentFilter) {
      mainIntentFilter = {
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [],
      };
      mainActivity['intent-filter'].push(mainIntentFilter);
    }

    ensureIntentCategory(mainIntentFilter, 'android.intent.category.LAUNCHER');
    ensureIntentCategory(mainIntentFilter, 'android.intent.category.HOME');
    ensureIntentCategory(mainIntentFilter, 'android.intent.category.DEFAULT');
    ensureIntentCategory(mainIntentFilter, 'android.intent.category.LEANBACK_LAUNCHER');

    mainApp.service = ensureArray(mainApp.service);
    const serviceExists = mainApp.service.some(
      (svc) => svc.$ && svc.$['android:name'] === '.MediaNotificationListenerService'
    );
    if (!serviceExists) {
      mainApp.service.push({
        $: {
          'android:name': '.MediaNotificationListenerService',
          'android:label': 'Clean Launcher Media Listener',
          'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name': 'android.service.notification.NotificationListenerService',
                },
              },
            ],
          },
        ],
      });
    }

    return modConfig;
  });

const withTvNativeFiles = (config) =>
  withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const packageName =
        (modConfig.android && modConfig.android.package) || DEFAULT_PACKAGE;
      const packagePath = packageName.replace(/\./g, path.sep);
      const projectRoot = modConfig.modRequest.projectRoot;
      const targetDir = path.join(
        projectRoot,
        'android',
        'app',
        'src',
        'main',
        'java',
        packagePath
      );

      fs.mkdirSync(targetDir, { recursive: true });

      const files = [
        'TvLauncherModule.kt',
        'TvLauncherPackage.kt',
        'MediaNotificationListenerService.kt',
        'MediaSessionTracker.kt',
      ];
      for (const fileName of files) {
        const src = path.join(projectRoot, 'native', 'android', fileName);
        if (!fs.existsSync(src)) {
          throw new Error(`Missing native Android TV source file: ${src}`);
        }
        const raw = fs.readFileSync(src, 'utf8');
        const updated = raw.replace(/^package\s+[\w.]+/m, `package ${packageName}`);
        fs.writeFileSync(path.join(targetDir, fileName), updated, 'utf8');
      }

      return modConfig;
    },
  ]);

const withTvMainApplication = (config) =>
  withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (contents.includes('TvLauncherPackage()')) {
      return modConfig;
    }

    const applyBlockRegex = /PackageList\(this\)\.packages\.apply\s*\{/;
    if (applyBlockRegex.test(contents)) {
      contents = contents.replace(
        applyBlockRegex,
        (match) => `${match}\n          add(TvLauncherPackage())`
      );
    } else {
      const returnPackagesRegex = /override fun getPackages\(\): List<ReactPackage>\s*=\s*PackageList\(this\)\.packages/;
      if (returnPackagesRegex.test(contents)) {
        contents = contents.replace(
          returnPackagesRegex,
          `override fun getPackages(): List<ReactPackage> =\n      PackageList(this).packages.apply {\n        add(TvLauncherPackage())\n      }`
        );
      }
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });

const withAndroidTvLauncher = (config) => {
  let result = config;
  result = withTvManifest(result);
  result = withTvNativeFiles(result);
  result = withTvMainApplication(result);
  return result;
};

module.exports = withAndroidTvLauncher;
