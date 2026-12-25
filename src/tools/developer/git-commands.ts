// Git command reference with search and categories.
import type { ToolMount } from '../types';
import { h, stack, panel, input, setChildren, debounce, copyText, toast, button } from '../../lib/ui';
import { ensureStyles, injectStyle, chip } from './_dev';

type Cmd = [string, string, string?]; // command, description, note
const DATA: Record<string, Cmd[]> = {
  'Setup & config': [
    ['git config --global user.name "Jane Doe"', 'Set the name attached to your commits'],
    ['git config --global user.email "jane@example.com"', 'Set the email attached to your commits'],
    ['git config --global init.defaultBranch main', 'Use "main" as the default branch for new repositories'],
    ['git config --global core.editor "code --wait"', 'Use VS Code as the editor for commit messages'],
    ['git config --global pull.rebase true', 'Rebase instead of merge when pulling'],
    ['git config --global alias.st status', 'Create a shortcut: git st = git status'],
    ['git config --list --show-origin', 'Show all settings and the file each comes from'],
    ['git config --global core.autocrlf input', 'Convert CRLF to LF on commit (macOS/Linux; use "true" on Windows)'],
    ['git config --global credential.helper cache', 'Remember HTTPS credentials in memory for a while'],
  ],
  'Create & clone': [
    ['git init', 'Create a new repository in the current folder'],
    ['git clone https://github.com/owner/repo.git', 'Copy a remote repository to your machine'],
    ['git clone --depth 1 <url>', 'Shallow clone: only the latest commit (fast)'],
    ['git clone --branch <branch> --single-branch <url>', 'Clone just one branch'],
    ['git clone --recurse-submodules <url>', 'Clone including submodules'],
  ],
  'Stage & commit': [
    ['git status', 'Show changed, staged and untracked files'],
    ['git status -sb', 'Short status with branch information'],
    ['git add <file>', 'Stage a file for the next commit'],
    ['git add .', 'Stage all changes in the current folder'],
    ['git add -p', 'Choose hunks to stage interactively'],
    ['git commit -m "message"', 'Commit staged changes with a message'],
    ['git commit -am "message"', 'Stage all tracked files and commit'],
    ['git commit --amend', 'Change the last commit (message and/or content)', 'Do not amend commits you already pushed to a shared branch.'],
    ['git commit --amend --no-edit', 'Add staged changes to the last commit, keeping its message'],
    ['git commit --allow-empty -m "trigger CI"', 'Create a commit without changes'],
    ['git rm <file>', 'Delete a file and stage the removal'],
    ['git rm --cached <file>', 'Stop tracking a file but keep it on disk'],
    ['git mv <old> <new>', 'Rename or move a file'],
  ],
  'Branches': [
    ['git branch', 'List local branches'],
    ['git branch -a', 'List local and remote branches'],
    ['git branch -vv', 'Show branches with their upstream and last commit'],
    ['git switch <branch>', 'Switch to a branch'],
    ['git switch -c <new-branch>', 'Create a branch and switch to it'],
    ['git checkout -b <new-branch>', 'Create and switch (older syntax)'],
    ['git branch -m <new-name>', 'Rename the current branch'],
    ['git branch -d <branch>', 'Delete a merged branch'],
    ['git branch -D <branch>', 'Force-delete a branch, even if unmerged'],
    ['git branch --merged main', 'List branches already merged into main'],
    ['git switch -', 'Go back to the previous branch'],
  ],
  'Merge & rebase': [
    ['git merge <branch>', 'Merge a branch into the current one'],
    ['git merge --no-ff <branch>', 'Merge and always create a merge commit'],
    ['git merge --squash <branch>', 'Combine all changes of a branch into one staged change'],
    ['git merge --abort', 'Cancel a merge that has conflicts'],
    ['git rebase main', 'Replay your commits on top of main'],
    ['git rebase -i HEAD~3', 'Interactively edit, squash or reorder the last 3 commits', 'Rewrites history: only for commits not yet shared.'],
    ['git rebase --continue', 'Continue after resolving conflicts'],
    ['git rebase --abort', 'Cancel a rebase and return to where you started'],
    ['git cherry-pick <commit>', 'Apply a single commit onto the current branch'],
    ['git cherry-pick -x <commit>', 'Cherry-pick and note the original commit in the message'],
    ['git mergetool', 'Open a visual tool to resolve conflicts'],
  ],
  'Remotes': [
    ['git remote -v', 'List remotes and their URLs'],
    ['git remote add origin <url>', 'Add a remote named origin'],
    ['git remote set-url origin <url>', 'Change the URL of a remote'],
    ['git fetch', 'Download new commits and branches without merging'],
    ['git fetch --prune', 'Fetch and remove deleted remote branches'],
    ['git pull', 'Fetch and merge (or rebase) the upstream branch'],
    ['git pull --rebase', 'Fetch and rebase your local commits on top'],
    ['git push', 'Upload commits to the upstream branch'],
    ['git push -u origin <branch>', 'Push a new branch and set its upstream'],
    ['git push --force-with-lease', 'Force-push safely: fails if someone else pushed in the meantime'],
    ['git push origin --delete <branch>', 'Delete a remote branch'],
    ['git push --tags', 'Push all tags'],
  ],
  'Inspect & compare': [
    ['git log', 'Show commit history'],
    ['git log --oneline --graph --decorate --all', 'Compact history graph of all branches'],
    ['git log -p <file>', 'History of a file with diffs'],
    ['git log --author="Jane"', 'Commits by an author'],
    ['git log -S "functionName"', 'Find commits that added or removed a string'],
    ['git log main..feature', 'Commits on feature that are not on main'],
    ['git diff', 'Unstaged changes'],
    ['git diff --staged', 'Staged changes (what will be committed)'],
    ['git diff main...feature', 'Changes on feature since it branched from main'],
    ['git diff --stat', 'Summary of changed files'],
    ['git show <commit>', 'Show one commit with its diff'],
    ['git blame <file>', 'Who last changed each line'],
    ['git shortlog -sn', 'Commit counts per author'],
    ['git reflog', 'Everything HEAD pointed to recently (rescue lost commits)'],
    ['git grep "text"', 'Search tracked files'],
  ],
  'Undo': [
    ['git restore <file>', 'Discard unstaged changes in a file'],
    ['git restore --staged <file>', 'Unstage a file (keep the changes)'],
    ['git restore --source=HEAD~1 <file>', 'Restore a file as it was one commit ago'],
    ['git reset HEAD~1', 'Undo the last commit, keep its changes unstaged'],
    ['git reset --soft HEAD~1', 'Undo the last commit, keep its changes staged'],
    ['git reset --hard HEAD~1', 'Delete the last commit and its changes', 'Destructive: uncommitted work is lost.'],
    ['git reset --hard origin/main', 'Make the branch exactly match the remote', 'Destructive: local commits and changes are lost.'],
    ['git revert <commit>', 'Create a new commit that undoes a commit (safe for shared branches)'],
    ['git clean -n', 'Preview which untracked files would be deleted'],
    ['git clean -fd', 'Delete untracked files and folders', 'Destructive.'],
    ['git checkout <commit> -- <file>', 'Bring back a file from a commit'],
  ],
  'Stash': [
    ['git stash', 'Save uncommitted changes and clean the working tree'],
    ['git stash push -m "wip: login" -u', 'Stash with a message, including untracked files'],
    ['git stash list', 'List stashes'],
    ['git stash pop', 'Apply the latest stash and remove it'],
    ['git stash apply stash@{2}', 'Apply a stash and keep it'],
    ['git stash drop stash@{0}', 'Delete a stash'],
    ['git stash show -p', 'Show the diff of the latest stash'],
  ],
  'Tags & releases': [
    ['git tag', 'List tags'],
    ['git tag v1.2.0', 'Create a lightweight tag'],
    ['git tag -a v1.2.0 -m "Release 1.2.0"', 'Create an annotated tag'],
    ['git push origin v1.2.0', 'Push one tag'],
    ['git tag -d v1.2.0 && git push origin :refs/tags/v1.2.0', 'Delete a tag locally and remotely'],
    ['git describe --tags', 'Describe the current commit relative to the latest tag'],
  ],
  'History rewriting': [
    ['git commit --fixup <commit>', 'Create a fixup commit for an earlier commit'],
    ['git rebase -i --autosquash main', 'Fold fixup commits into their targets'],
    ['git filter-repo --path secrets.txt --invert-paths', 'Remove a file from all history (needs git-filter-repo)', 'Rotate any leaked secrets as well.'],
    ['git commit --amend --author="Jane <jane@example.com>"', 'Change the author of the last commit'],
  ],
  'Submodules & worktrees': [
    ['git submodule add <url> <path>', 'Add a submodule'],
    ['git submodule update --init --recursive', 'Fetch and check out all submodules'],
    ['git worktree add ../hotfix hotfix-branch', 'Check out another branch in a second folder'],
    ['git worktree list', 'List worktrees'],
    ['git worktree remove ../hotfix', 'Remove a worktree'],
  ],
  'Debugging & maintenance': [
    ['git bisect start', 'Start a binary search for the commit that introduced a bug'],
    ['git bisect bad / git bisect good <commit>', 'Mark the current commit as bad and a known good commit'],
    ['git bisect reset', 'Finish bisecting'],
    ['git gc', 'Clean up and optimise the repository'],
    ['git fsck', 'Check the repository for corruption'],
    ['git count-objects -vH', 'Show repository size'],
    ['git ls-files', 'List tracked files'],
    ['git check-ignore -v <file>', 'Explain which .gitignore rule ignores a file'],
    ['git archive --format=zip HEAD > repo.zip', 'Export the current commit as a ZIP'],
  ],
};

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-gitcmd',
    `.dv-gc{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)}
.dv-gc:last-child{border-bottom:0}
.dv-gc code{font-family:var(--mono);font-size:13.5px;background:var(--surface-2);border:1.5px solid transparent;border-radius:6px;padding:3px 7px;word-break:break-word}
.dv-gc .d{font-size:14.5px;color:var(--text-2)}
.dv-gc .n{display:block;font-size:13.5px;color:var(--warning);margin-top:2px}
@media (max-width:700px){.dv-gc{grid-template-columns:1fr auto}.dv-gc .d{grid-column:1/-1;grid-row:2}}`,
  );
  let cat = 'All';
  const cats = ['All', ...Object.keys(DATA)];
  const all = Object.entries(DATA).flatMap(([c, list]) => list.map((x) => ({ cat: c, cmd: x[0], desc: x[1], note: x[2] })));
  const search = input({ placeholder: 'Search: undo commit, delete branch, stash, rebase…', attrs: { type: 'search', 'aria-label': 'Search git commands' } });
  const chips = h('div', { class: 'dv-flex' });
  const list = h('div', { class: 'tk-col' });
  const count = h('span', { class: 'tk-hint' });
  function renderChips() {
    setChildren(chips, cats.map((c) => chip(c, c === cat, () => { cat = c; renderChips(); render(); }, c === 'All' ? all.length : DATA[c].length)));
  }
  function render() {
    const q = search.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const items = all.filter((x) => (cat === 'All' || x.cat === cat) && words.every((w) => `${x.cmd} ${x.desc} ${x.cat}`.toLowerCase().includes(w)));
    count.textContent = `${items.length} command${items.length === 1 ? '' : 's'}`;
    const groups = Object.keys(DATA).map((c) => ({ c, items: items.filter((x) => x.cat === c) })).filter((g) => g.items.length);
    setChildren(
      list,
      groups.length
        ? groups.map((g) =>
            panel(
              g.c,
              g.items.map((x) =>
                h(
                  'div',
                  { class: 'dv-gc' },
                  h('code', null, x.cmd),
                  h('div', { class: 'd' }, x.desc, x.note ? h('span', { class: 'n' }, `⚠ ${x.note}`) : null),
                  button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Copy command', onClick: async () => { await copyText(x.cmd); toast('Copied'); } }),
                ),
              ),
            ),
          )
        : [h('div', { class: 'tk-hint' }, 'No commands match your search.')],
    );
  }
  search.addEventListener('input', debounce(render, 60));
  root.append(stack(panel({ title: 'Find a command', actions: [count] }, search, h('div', { style: 'margin-top:12px' }, chips)), list));
  renderChips();
  render();
};

export default mount;
