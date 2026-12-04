// .gitignore generator: combine templates for languages, frameworks, editors and operating systems.
import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, checkbox, setChildren, debounce, copyButton, downloadButton } from '../../lib/ui';
import { ensureStyles, chip } from './_dev';

interface Tpl {
  id: string;
  name: string;
  group: 'Languages' | 'Frameworks & tools' | 'Editors & IDEs' | 'Operating systems' | 'Misc';
  body: string;
}

const T: Tpl[] = [
  { id: 'node', name: 'Node.js', group: 'Languages', body: `node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*
.npm/
.yarn/cache
.yarn/unplugged
.yarn/build-state.yml
.yarn/install-state.gz
.pnp.*
*.tsbuildinfo
.eslintcache
.stylelintcache
coverage/
.nyc_output/
dist/
build/
out/
.cache/
.parcel-cache/
.turbo/
.env
.env.*
!.env.example` },
  { id: 'python', name: 'Python', group: 'Languages', body: `__pycache__/
*.py[cod]
*$py.class
*.so
.Python
build/
dist/
*.egg-info/
.eggs/
wheels/
pip-wheel-metadata/
.venv/
venv/
env/
ENV/
.python-version
.pytest_cache/
.mypy_cache/
.ruff_cache/
.pytype/
.tox/
.nox/
.coverage
.coverage.*
htmlcov/
coverage.xml
.ipynb_checkpoints/
instance/
.env` },
  { id: 'java', name: 'Java', group: 'Languages', body: `*.class
*.log
*.jar
*.war
*.ear
*.nar
hs_err_pid*
replay_pid*
target/
out/
bin/` },
  { id: 'kotlin', name: 'Kotlin', group: 'Languages', body: `*.class
*.jar
.kotlin/
build/
out/` },
  { id: 'go', name: 'Go', group: 'Languages', body: `*.exe
*.exe~
*.dll
*.so
*.dylib
*.test
*.out
coverage.*
go.work
go.work.sum
vendor/
bin/` },
  { id: 'rust', name: 'Rust', group: 'Languages', body: `target/
**/*.rs.bk
*.pdb
# Remove the next line for libraries:
# Cargo.lock` },
  { id: 'c', name: 'C / C++', group: 'Languages', body: `*.o
*.obj
*.ko
*.elf
*.a
*.lib
*.so
*.so.*
*.dylib
*.dll
*.exe
*.out
*.app
*.d
*.gch
*.pch
build/
cmake-build-*/
CMakeFiles/
CMakeCache.txt
cmake_install.cmake
compile_commands.json` },
  { id: 'dotnet', name: 'C# / .NET', group: 'Languages', body: `bin/
obj/
[Dd]ebug/
[Rr]elease/
x64/
x86/
*.user
*.suo
*.userosscache
*.sln.docstates
.vs/
*.nupkg
*.snupkg
packages/
project.lock.json
TestResults/
*.trx
appsettings.Development.json` },
  { id: 'php', name: 'PHP / Composer', group: 'Languages', body: `vendor/
composer.phar
.phpunit.result.cache
.phpunit.cache/
.php-cs-fixer.cache
.env` },
  { id: 'ruby', name: 'Ruby', group: 'Languages', body: `*.gem
*.rbc
.bundle/
vendor/bundle/
.byebug_history
coverage/
log/*
tmp/*
!log/.keep
!tmp/.keep
.rspec_status` },
  { id: 'swift', name: 'Swift / Xcode', group: 'Languages', body: `xcuserdata/
*.xcscmblueprint
*.xccheckout
DerivedData/
build/
*.moved-aside
*.hmap
*.ipa
*.dSYM.zip
*.dSYM
.build/
.swiftpm/
Pods/
Carthage/Build/
fastlane/report.xml
fastlane/Preview.html
fastlane/screenshots/**/*.png
fastlane/test_output` },
  { id: 'dart', name: 'Dart / Flutter', group: 'Languages', body: `.dart_tool/
.packages
.pub-cache/
.pub/
build/
.flutter-plugins
.flutter-plugins-dependencies
*.iml
android/.gradle/
android/local.properties
ios/Flutter/Generated.xcconfig
ios/Pods/
ios/.symlinks/` },
  { id: 'r', name: 'R', group: 'Languages', body: `.Rhistory
.RData
.Rproj.user/
.Ruserdata
*.Rproj
renv/library/
*_cache/
/cache/` },
  { id: 'elixir', name: 'Elixir', group: 'Languages', body: `/_build/
/cover/
/deps/
/doc/
erl_crash.dump
*.ez
*.beam
/tmp/` },
  { id: 'scala', name: 'Scala / sbt', group: 'Languages', body: `target/
project/target/
project/project/
.bsp/
.metals/
.bloop/
metals.sbt` },
  { id: 'haskell', name: 'Haskell', group: 'Languages', body: `dist/
dist-newstyle/
.stack-work/
cabal.project.local*
*.hi
*.o
.ghc.environment.*` },
  { id: 'react', name: 'React / Vite', group: 'Frameworks & tools', body: `node_modules/
dist/
dist-ssr/
*.local
.vite/
coverage/` },
  { id: 'next', name: 'Next.js', group: 'Frameworks & tools', body: `.next/
out/
next-env.d.ts
.vercel/
*.tsbuildinfo` },
  { id: 'nuxt', name: 'Nuxt', group: 'Frameworks & tools', body: `.nuxt/
.output/
.data/
.nitro/
.cache/
dist/` },
  { id: 'astro', name: 'Astro', group: 'Frameworks & tools', body: `dist/
.astro/` },
  { id: 'angular', name: 'Angular', group: 'Frameworks & tools', body: `/dist/
/tmp/
/out-tsc/
/.angular/cache
/coverage/
/libpeerconnection.log
testem.log
/typings` },
  { id: 'svelte', name: 'SvelteKit', group: 'Frameworks & tools', body: `.svelte-kit/
build/
.vercel/
.netlify/` },
  { id: 'django', name: 'Django', group: 'Frameworks & tools', body: `*.log
local_settings.py
db.sqlite3
db.sqlite3-journal
media/
staticfiles/` },
  { id: 'laravel', name: 'Laravel', group: 'Frameworks & tools', body: `/vendor/
/node_modules/
/public/hot
/public/storage
/public/build
/storage/*.key
/storage/pail
.env
.env.backup
.env.production
.phpunit.result.cache
Homestead.json
Homestead.yaml
auth.json` },
  { id: 'rails', name: 'Ruby on Rails', group: 'Frameworks & tools', body: `/log/*
/tmp/*
!/log/.keep
!/tmp/.keep
/storage/*
!/storage/.keep
/public/assets
/public/packs
/config/master.key
/config/credentials/*.key
/node_modules` },
  { id: 'gradle', name: 'Gradle', group: 'Frameworks & tools', body: `.gradle/
build/
!gradle/wrapper/gradle-wrapper.jar
!**/src/main/**/build/
!**/src/test/**/build/
local.properties` },
  { id: 'maven', name: 'Maven', group: 'Frameworks & tools', body: `target/
pom.xml.tag
pom.xml.releaseBackup
pom.xml.versionsBackup
pom.xml.next
release.properties
dependency-reduced-pom.xml
buildNumber.properties
.mvn/timing.properties
.mvn/wrapper/maven-wrapper.jar` },
  { id: 'android', name: 'Android', group: 'Frameworks & tools', body: `*.apk
*.aab
*.ap_
*.dex
.gradle/
build/
local.properties
captures/
.externalNativeBuild/
.cxx/
*.jks
*.keystore
google-services.json` },
  { id: 'unity', name: 'Unity', group: 'Frameworks & tools', body: `/[Ll]ibrary/
/[Tt]emp/
/[Oo]bj/
/[Bb]uild/
/[Bb]uilds/
/[Ll]ogs/
/[Uu]ser[Ss]ettings/
/[Mm]emoryCaptures/
*.csproj
*.unityproj
*.sln
*.pidb
*.booproj
*.svd
*.userprefs
*.apk
*.aab
*.unitypackage
crashlytics-build.properties` },
  { id: 'terraform', name: 'Terraform', group: 'Frameworks & tools', body: `**/.terraform/*
*.tfstate
*.tfstate.*
crash.log
crash.*.log
*.tfvars
*.tfvars.json
override.tf
override.tf.json
*_override.tf
*_override.tf.json
.terraformrc
terraform.rc` },
  { id: 'docker', name: 'Docker', group: 'Frameworks & tools', body: `docker-compose.override.yml
.docker/
*.tar` },
  { id: 'jupyter', name: 'Jupyter', group: 'Frameworks & tools', body: `.ipynb_checkpoints/
*/.ipynb_checkpoints/*
profile_default/
ipython_config.py` },
  { id: 'hugo', name: 'Hugo / Jekyll', group: 'Frameworks & tools', body: `/public/
/resources/_gen/
.hugo_build.lock
_site/
.jekyll-cache/
.jekyll-metadata
.sass-cache/` },
  { id: 'latex', name: 'LaTeX', group: 'Frameworks & tools', body: `*.aux
*.lof
*.log
*.lot
*.fls
*.out
*.toc
*.fmt
*.fot
*.cb
*.cb2
*.bbl
*.bcf
*.blg
*-blx.aux
*-blx.bib
*.run.xml
*.fdb_latexmk
*.synctex
*.synctex.gz
*.pdfsync
*.nav
*.snm
*.vrb` },
  { id: 'vscode', name: 'VS Code', group: 'Editors & IDEs', body: `.vscode/*
!.vscode/settings.json
!.vscode/tasks.json
!.vscode/launch.json
!.vscode/extensions.json
!.vscode/*.code-snippets
.history/
*.vsix` },
  { id: 'jetbrains', name: 'JetBrains (IntelliJ, WebStorm, PyCharm…)', group: 'Editors & IDEs', body: `.idea/
*.iml
*.ipr
*.iws
out/
.idea_modules/
atlassian-ide-plugin.xml
cmake-build-*/
.fleet/` },
  { id: 'vim', name: 'Vim', group: 'Editors & IDEs', body: `[._]*.s[a-v][a-z]
!*.svg
[._]*.sw[a-p]
[._]s[a-rt-v][a-z]
[._]ss[a-gi-z]
[._]sw[a-p]
Session.vim
Sessionx.vim
.netrwhist
*~
tags
[._]*.un~` },
  { id: 'emacs', name: 'Emacs', group: 'Editors & IDEs', body: `*~
\\#*\\#
/.emacs.desktop
/.emacs.desktop.lock
*.elc
auto-save-list
tramp
.\\#*
.projectile
.dir-locals-2.el` },
  { id: 'sublime', name: 'Sublime Text', group: 'Editors & IDEs', body: `*.tmlanguage.cache
*.tmPreferences.cache
*.stTheme.cache
*.sublime-workspace
sftp-config.json
sftp-config-alt*.json` },
  { id: 'eclipse', name: 'Eclipse', group: 'Editors & IDEs', body: `.metadata
bin/
tmp/
*.tmp
*.bak
*.swp
*~.nib
local.properties
.settings/
.loadpath
.recommenders
.project
.classpath
.factorypath
.externalToolBuilders/
*.launch` },
  { id: 'netbeans', name: 'NetBeans', group: 'Editors & IDEs', body: `**/nbproject/private/
**/nbproject/Makefile-*.mk
**/nbproject/Package-*.bash
build/
nbbuild/
dist/
nbdist/
.nb-gradle/` },
  { id: 'visualstudio', name: 'Visual Studio', group: 'Editors & IDEs', body: `.vs/
*.suo
*.user
*.userosscache
*.sln.docstates
[Dd]ebug/
[Rr]elease/
ipch/
*.aps
*.ncb
*.opendb
*.opensdf
*.sdf
*.cachefile
*.VC.db
*.VC.VC.opendb` },
  { id: 'macos', name: 'macOS', group: 'Operating systems', body: `.DS_Store
.AppleDouble
.LSOverride
Icon?
._*
.DocumentRevisions-V100
.fseventsd
.Spotlight-V100
.TemporaryItems
.Trashes
.VolumeIcon.icns
.com.apple.timemachine.donotpresent
.AppleDB
.AppleDesktop
Network Trash Folder
Temporary Items
.apdisk` },
  { id: 'windows', name: 'Windows', group: 'Operating systems', body: `Thumbs.db
Thumbs.db:encryptable
ehthumbs.db
ehthumbs_vista.db
*.stackdump
[Dd]esktop.ini
$RECYCLE.BIN/
*.cab
*.msi
*.msix
*.msm
*.msp
*.lnk` },
  { id: 'linux', name: 'Linux', group: 'Operating systems', body: `*~
.fuse_hidden*
.directory
.Trash-*
.nfs*` },
  { id: 'env', name: 'Secrets & env files', group: 'Misc', body: `.env
.env.*
!.env.example
*.pem
*.key
*.p12
*.pfx
secrets.*
credentials.json` },
  { id: 'logs', name: 'Logs', group: 'Misc', body: `logs/
*.log
npm-debug.log*
*.log.*` },
  { id: 'archives', name: 'Archives', group: 'Misc', body: `*.7z
*.jar
*.rar
*.zip
*.gz
*.tgz
*.bzip
*.bz2
*.xz
*.lzma
*.cab
*.xar
*.iso
*.tar
*.dmg
*.xpi
*.gem
*.egg
*.deb
*.rpm
*.msi
*.msm
*.msp
*.txz` },
  { id: 'sqlite', name: 'Databases (SQLite)', group: 'Misc', body: `*.db
*.sqlite
*.sqlite3
*.db-journal
*.db-shm
*.db-wal` },
];

const GROUPS: Tpl['group'][] = ['Languages', 'Frameworks & tools', 'Editors & IDEs', 'Operating systems', 'Misc'];

const mount: ToolMount = (root) => {
  ensureStyles();
  const selected = new Set<string>(['node', 'macos', 'windows', 'vscode', 'env']);
  const search = input({ placeholder: 'Search templates: python, unity, jetbrains…', attrs: { type: 'search', 'aria-label': 'Search templates' } });
  const groupsBox = h('div', { class: 'tk-col' });
  const dedupe = checkbox('Remove duplicate lines', { checked: true, onChange: () => build() });
  const headers = checkbox('Section headers', { checked: true, onChange: () => build() });
  const custom = textarea({ rows: 4, mono: true, placeholder: 'Your own rules, e.g.\n/uploads/\n*.local.json' });
  const out = textarea({ rows: 22, mono: true, readonly: true });
  const info = h('span', { class: 'tk-hint' });
  function renderPicker() {
    const q = search.value.trim().toLowerCase();
    setChildren(
      groupsBox,
      GROUPS.map((g) => {
        const items = T.filter((t) => t.group === g && (!q || t.name.toLowerCase().includes(q) || t.id.includes(q)));
        if (!items.length) return null;
        return h('div', null, h('div', { class: 'dv-section-title' }, g), h('div', { class: 'dv-flex', style: 'margin-top:4px' }, items.map((t) => chip(t.name, selected.has(t.id), () => { if (selected.has(t.id)) selected.delete(t.id); else selected.add(t.id); renderPicker(); build(); }))));
      }),
    );
  }
  function build() {
    const seen = new Set<string>();
    const parts: string[] = [`# .gitignore generated by ToolNest for: ${T.filter((t) => selected.has(t.id)).map((t) => t.name).join(', ') || 'custom rules'}`];
    const sections = T.filter((t) => selected.has(t.id)).map((t) => ({ name: t.name, body: t.body }));
    if (custom.value.trim()) sections.push({ name: 'Custom', body: custom.value.trim() });
    let rules = 0;
    for (const s of sections) {
      const lines = s.body.split('\n').filter((l) => {
        const key = l.trim();
        if (!key || key.startsWith('#')) return true;
        if (dedupe.input.checked && seen.has(key)) return false;
        seen.add(key);
        rules++;
        return true;
      });
      if (!lines.some((l) => l.trim() && !l.trim().startsWith('#'))) continue;
      parts.push((headers.input.checked ? `\n### ${s.name} ###\n` : '\n') + lines.join('\n'));
    }
    out.value = parts.join('\n').replace(/\r/g, '') + '\n';
    info.textContent = `${sections.length} template${sections.length === 1 ? '' : 's'} · ${rules} rules`;
  }
  search.addEventListener('input', debounce(renderPicker, 60));
  custom.addEventListener('input', debounce(build, 120));
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-grid-2' },
        h('div', { class: 'tk-col' }, panel('Templates', search, h('div', { style: 'margin-top:12px' }, groupsBox)), panel('Custom rules', custom, h('div', { class: 'dv-flex', style: 'margin-top:10px;gap:16px' }, dedupe, headers))),
        panel({ title: '.gitignore', actions: [info, copyButton(() => out.value), downloadButton('Download', () => out.value, '.gitignore')] }, out),
      ),
    ),
  );
  renderPicker();
  build();
};

export default mount;
