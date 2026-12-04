# Secret Sweep

Secret Sweep helps you find passwords, API keys, tokens, and private keys that may have been left in your code. For example, if you forget to remove a test API key before sharing your code, the scanner can show you which file and line to check.

## Start here

1. Open the [live dashboard](https://secret-scanner-git.vercel.app/).
2. Click **Run sample scan**. You should see three findings from demo files.
3. Click **Choose folder** to scan your own project, or **Choose files** to check a few files.

The live dashboard needs no install. Your files are scanned in your browser and stay on your device.

## Read your results

- **High** means the scanner matched a pattern such as a known token format or a private-key header. **Medium** means it found something that looks like a password or another credential.
- A **finding** shows what matched and where. Open the file at the shown line to check whether the value is real. **Export JSON** saves these details and skips the secret value itself.
- **0 findings** means the rules found no matches in the content they checked. Open **What was skipped?** to see gaps in coverage. The browser skips items such as binary files, files over 2 MB, and lines over 4,096 characters.

The browser checks the files you select. Use the Git commands below to check earlier commits.

## Check your code with Git

Install **Git** and **Node.js 22 or newer**. Clone or download this repository, then open a terminal in the Git project you want to check. Replace `/path/to/Secret-Scanner` in these examples with the full path where you saved Secret Sweep.

```sh
node "/path/to/Secret-Scanner/cli/git-sweep.cjs" staged
node "/path/to/Secret-Scanner/cli/git-sweep.cjs" install-hook
node "/path/to/Secret-Scanner/cli/git-sweep.cjs" history
```

| Command | When to use it |
| --- | --- |
| `staged` | After `git add`, check the new or changed lines that will go into your next commit. |
| `install-hook` | Set up Git to run that check before each commit. High matches stop the commit. An existing hook stays in place. |
| `history` | Check older commits available on your computer, including versions of files you later deleted. |

Add `--json` to `staged` or `history` to get a JSON report. Exit code `0` means no High matches, `1` means a High match, and `2` means the scan could not finish, such as when a staged line is too long.

## Ignore a known fake secret

If a test file contains a fake token, create `.secretsweep.json` in the top folder of the project you are scanning.

```json
{
  "allow": [
    { "path": "tests/fixtures/demo.js", "rule": "GitHub token" }
  ]
}
```

Use the exact file path and rule name from your report. This example ignores GitHub token matches in that one file. The dashboard reads the config when you select the project folder. Run `git add .secretsweep.json` to use it in your next pre-commit check.

If you find a real secret that was already shared, revoke or replace it with the service that issued it. Deleting the line leaves older Git commits intact.

## Use the Codex skill

Install [the Secret Sweep skill](.agents/skills/secret-sweep/SKILL.md) by asking Codex to install `.agents/skills/secret-sweep` from `amrit100612/Secret-Scanner`. Keep a local copy of this repository for the CLI, then open the project you want to check and ask **“Use $secret-sweep to scan my staged changes.”**

## Run offline or work on the project

- Run `npm run build:offline` from this repository, then open `dist/secret-sweep.html` in your browser.
- Run `npm test` for the automated checks. For the browser test, run `npm ci`, `npx playwright install chromium`, then `npm run test:browser`.
- Open a pull request for changes to `main`. The GitHub **Tests** check must pass before merging. Vercel deploys from `main`.
