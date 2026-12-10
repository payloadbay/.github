#!/usr/bin/env node

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "../..");
const baselineConfigPath = resolve(
  repositoryRoot,
  ".github/repository-baseline.json",
);
const labelsPath = resolve(repositoryRoot, ".github/labels.json");

export function hashContent(content) {
  return createHash("sha256").update(content).digest("hex");
}

export function selectManagedFilePaths(config, repositoryName) {
  return [
    ...new Set([
      ...config.managedFiles,
      ...(config.managedFileGroups ?? [])
        .filter((group) => group.repositories.includes(repositoryName))
        .flatMap((group) => group.files),
    ]),
  ];
}

export function selectRepositories(repositories, config, requestedRepository) {
  const excluded = new Set(config.excludedRepositories);

  return repositories
    .filter((repository) => !repository.archived)
    .filter((repository) => !repository.fork)
    .filter((repository) => !excluded.has(repository.name))
    .filter(
      (repository) =>
        !requestedRepository || repository.name === requestedRepository,
    )
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function resolveRepositoryModules(config, declaration) {
  if (declaration === null) {
    return [];
  }
  if (
    !declaration ||
    declaration.version !== 1 ||
    !Array.isArray(declaration.modules) ||
    declaration.modules.length === 0
  ) {
    throw new Error("repository module declaration must contain version 1 and modules");
  }

  const resolved = [];
  const visited = new Set();
  const visiting = new Set();
  const resolveModule = (name) => {
    const module = config.modules?.[name];
    if (!module) {
      throw new Error(`Unknown repository module: ${name}`);
    }
    if (visited.has(name)) {
      return;
    }
    if (visiting.has(name)) {
      throw new Error(`Circular repository module dependency: ${name}`);
    }
    visiting.add(name);
    for (const dependency of module.requires) {
      resolveModule(dependency);
    }
    visiting.delete(name);
    visited.add(name);
    resolved.push({ name, ...module });
  };

  for (const name of new Set(declaration.modules)) {
    resolveModule(name);
  }
  return resolved;
}

function mergeModuleValues(target, incoming, kind, moduleName) {
  for (const [key, value] of Object.entries(incoming)) {
    if (target[key] !== undefined && target[key] !== value) {
      throw new Error(
        `Conflicting ${kind} ${key} from repository module ${moduleName}`,
      );
    }
    target[key] = value;
  }
}

export function resolveModuleContract(modules) {
  const contract = {
    files: [],
    packagePatch: { fields: {}, scripts: {}, devDependencies: {} },
    rulesets: [],
  };
  const managedTargets = new Set();
  const rulesetNames = new Set();

  for (const module of modules) {
    for (const file of module.files) {
      if (!file?.source || !file?.target) {
        throw new Error(`Invalid file mapping in repository module ${module.name}`);
      }
      if (managedTargets.has(file.target)) {
        throw new Error(
          `Conflicting managed target ${file.target} from repository module ${module.name}`,
        );
      }
      managedTargets.add(file.target);
      contract.files.push(file);
    }
    mergeModuleValues(
      contract.packagePatch.fields,
      module.packagePatch.fields,
      "package field",
      module.name,
    );
    mergeModuleValues(
      contract.packagePatch.scripts,
      module.packagePatch.scripts,
      "package script",
      module.name,
    );
    mergeModuleValues(
      contract.packagePatch.devDependencies,
      module.packagePatch.devDependencies,
      "devDependency",
      module.name,
    );
    for (const ruleset of module.rulesets) {
      if (rulesetNames.has(ruleset.name)) {
        throw new Error(`Conflicting ruleset ${ruleset.name} from repository module ${module.name}`);
      }
      rulesetNames.add(ruleset.name);
      contract.rulesets.push(ruleset);
    }
  }
  return contract;
}

export function validateModulePackage(packageContent, contract) {
  if (
    Object.keys(contract.packagePatch.fields).length === 0 &&
    Object.keys(contract.packagePatch.scripts).length === 0 &&
    Object.keys(contract.packagePatch.devDependencies).length === 0
  ) {
    return [];
  }

  let packageJson;
  try {
    packageJson = JSON.parse(packageContent ?? "");
  } catch {
    return ["package.json is missing or invalid JSON"];
  }

  const errors = [];
  for (const [field, value] of Object.entries(contract.packagePatch.fields)) {
    if (packageJson[field] !== value) {
      errors.push(`package field ${field} does not match baseline`);
    }
  }
  const scripts = packageJson.scripts ?? {};
  for (const [script, value] of Object.entries(contract.packagePatch.scripts)) {
    if (scripts[script] !== value) {
      errors.push(`package script ${script} does not match baseline`);
    }
  }
  const dependencies = packageJson.devDependencies ?? {};
  for (const [dependency, value] of Object.entries(contract.packagePatch.devDependencies)) {
    if (dependencies[dependency] !== value) {
      errors.push(`devDependency ${dependency} does not match baseline`);
    }
  }

  return errors;
}

async function requestModuleApplication(
  api,
  owner,
  sourceRepository,
  sourceBranch,
  repository,
) {
  console.log("  requesting module application through Repository Baseline");
  await api.mutate(
    `/repos/${owner}/${sourceRepository}/actions/workflows/module-bootstrap.yml/dispatches`,
    {
      method: "POST",
      body: {
        ref: sourceBranch,
        inputs: { repository },
      },
    },
  );
}

export function planLabelChanges(currentLabels, desiredLabels) {
  const currentByName = new Map(
    currentLabels.map((label) => [label.name, label]),
  );
  const create = [];
  const update = [];

  for (const desired of desiredLabels) {
    const current = currentByName.get(desired.name);
    if (!current) {
      create.push(desired);
      continue;
    }

    if (
      current.color.toLowerCase() !== desired.color.toLowerCase() ||
      (current.description ?? "") !== (desired.description ?? "")
    ) {
      update.push(desired);
    }
  }

  const desiredNames = new Set(desiredLabels.map((label) => label.name));
  const unmanaged = currentLabels
    .filter((label) => !desiredNames.has(label.name))
    .map((label) => label.name)
    .sort();

  return { create, update, unmanaged };
}

function normalizeAutolink(autolink) {
  return {
    key_prefix: autolink.keyPrefix ?? autolink.key_prefix,
    url_template: autolink.urlTemplate ?? autolink.url_template,
    is_alphanumeric:
      autolink.isAlphanumeric ?? autolink.is_alphanumeric ?? false,
  };
}

export function planAutolinkChanges(
  currentAutolinks,
  desiredAutolinks,
  managedPrefixes,
) {
  const managed = new Set(managedPrefixes);
  const desired = desiredAutolinks.map(normalizeAutolink);
  const desiredByPrefix = new Map();

  for (const autolink of desired) {
    if (!managed.has(autolink.key_prefix)) {
      throw new Error(
        `Autolink prefix ${autolink.key_prefix} is not in the managed namespace`,
      );
    }
    if (desiredByPrefix.has(autolink.key_prefix)) {
      throw new Error(`Duplicate autolink prefix: ${autolink.key_prefix}`);
    }
    desiredByPrefix.set(autolink.key_prefix, autolink);
  }

  const currentByPrefix = new Map(
    currentAutolinks.map((autolink) => [autolink.key_prefix, autolink]),
  );
  const create = [];
  const replace = [];

  for (const autolink of desired) {
    const current = currentByPrefix.get(autolink.key_prefix);
    if (!current) {
      create.push(autolink);
    } else if (
      current.url_template !== autolink.url_template ||
      Boolean(current.is_alphanumeric) !== autolink.is_alphanumeric
    ) {
      replace.push({ current, desired: autolink });
    }
  }

  const remove = currentAutolinks.filter(
    (autolink) =>
      managed.has(autolink.key_prefix) &&
      !desiredByPrefix.has(autolink.key_prefix),
  );
  const unmanaged = currentAutolinks.filter(
    (autolink) => !managed.has(autolink.key_prefix),
  );

  return { create, replace, remove, unmanaged };
}

export function portableRepositorySettings(declaredSettings) {
  return {
    default_branch: declaredSettings.default_branch,
    allow_squash_merge: declaredSettings.allow_squash_merge,
    allow_merge_commit: declaredSettings.allow_merge_commit,
    allow_rebase_merge: declaredSettings.allow_rebase_merge,
    allow_auto_merge: declaredSettings.allow_auto_merge,
    delete_branch_on_merge: declaredSettings.delete_branch_on_merge,
    allow_update_branch: declaredSettings.allow_update_branch,
    squash_merge_commit_title: declaredSettings.squash_merge_commit_title,
    squash_merge_commit_message: declaredSettings.squash_merge_commit_message,
  };
}

export function repositorySettingsDiffer(currentRepository, desiredSettings) {
  return Object.entries(desiredSettings).some(
    ([key, value]) => value !== undefined && currentRepository[key] !== value,
  );
}

export function deployKeyBypassAllowed(config, repository) {
  const repositories = config.deployKeyBypassRepositories ?? [];
  if (
    !Array.isArray(repositories) ||
    repositories.some((name) =>
      typeof name !== "string" || !/^[A-Za-z0-9_.-]+$/.test(name)
    )
  ) {
    throw new Error("deployKeyBypassRepositories must contain repository names");
  }

  return repositories.includes(repository);
}

/**
 * Extra required status checks declared for one target repository. Each entry
 * names a check context and the integration that reports it.
 */
export function repositoryRequiredChecks(config, repository) {
  const declared = config.requiredStatusChecks ?? {};
  if (typeof declared !== "object" || declared === null || Array.isArray(declared)) {
    throw new Error("requiredStatusChecks must map repository names to checks");
  }
  const checks = declared[repository] ?? [];
  if (
    !Array.isArray(checks) ||
    checks.some(
      (check) =>
        typeof check?.context !== "string" ||
        check.context === "" ||
        !Number.isInteger(check.integration_id),
    )
  ) {
    throw new Error(
      `requiredStatusChecks.${repository} must list checks with a context and an integer integration_id`,
    );
  }
  return checks.map((check) => ({
    context: check.context,
    integration_id: check.integration_id,
  }));
}

function withRequiredChecks(rules, checks) {
  if (checks.length === 0) {
    return rules;
  }
  return (rules ?? []).map((rule) => {
    if (rule.type !== "required_status_checks") {
      return rule;
    }
    const existing = rule.parameters?.required_status_checks ?? [];
    const added = checks.filter(
      (check) => !existing.some((item) => item.context === check.context),
    );
    return {
      ...rule,
      parameters: {
        ...rule.parameters,
        required_status_checks: [...existing, ...added],
      },
    };
  });
}

export function strictRulesetNames(config) {
  const names = config.rulesetsWithoutSyncBypass ?? [];
  if (!Array.isArray(names) || names.some((name) => typeof name !== "string")) {
    throw new Error("rulesetsWithoutSyncBypass must contain ruleset names");
  }

  return names;
}

/**
 * Options for `normalizeRuleset`. Rulesets named in `rulesetsWithoutSyncBypass`
 * keep exactly the bypass actors declared in the source: no synchronization app
 * and no deploy key is added, and existing ones are reported as drift.
 */
export function rulesetNormalizeOptions(config, rulesetName, options) {
  return strictRulesetNames(config).includes(rulesetName) ? {} : options;
}

export function normalizeRuleset(ruleset, options = {}) {
  const {
    appId,
    injectAppBypass = false,
    allowDeployKeyBypass = false,
    requiredChecks = [],
  } = options;
  const bypassActors = (ruleset.bypass_actors ?? [])
    .filter(
      (actor) =>
        !(
          actor.actor_type === "Integration" &&
          Number(actor.actor_id) === Number(appId)
        ),
    )
    .map((actor) => ({
      actor_id: actor.actor_id,
      actor_type: actor.actor_type,
      bypass_mode: actor.bypass_mode,
    }));

  if (
    allowDeployKeyBypass &&
    !bypassActors.some((actor) => actor.actor_type === "DeployKey")
  ) {
    bypassActors.push({
      actor_id: null,
      actor_type: "DeployKey",
      bypass_mode: "always",
    });
  }

  if (injectAppBypass) {
    if (!appId) {
      throw new Error("BASELINE_APP_ID is required to inject a ruleset bypass");
    }
    bypassActors.push({
      actor_id: Number(appId),
      actor_type: "Integration",
      bypass_mode: "always",
    });
  }

  return {
    name: ruleset.name,
    target: ruleset.target,
    enforcement: ruleset.enforcement,
    bypass_actors: bypassActors,
    conditions: ruleset.conditions,
    rules: withRequiredChecks(ruleset.rules, requiredChecks),
  };
}

function rulesetsEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function planRulesetChanges(sourceRulesets, targetRulesets, prefix) {
  const sourceByName = new Map(
    sourceRulesets
      .filter((ruleset) => ruleset.name.startsWith(prefix))
      .map((ruleset) => [ruleset.name, ruleset]),
  );
  const targetByName = new Map(
    targetRulesets
      .filter((ruleset) => ruleset.name.startsWith(prefix))
      .map((ruleset) => [ruleset.name, ruleset]),
  );

  if (
    sourceByName.size !==
    sourceRulesets.filter((ruleset) => ruleset.name.startsWith(prefix)).length
  ) {
    throw new Error(
      `Duplicate source ruleset name in reserved namespace ${prefix}`,
    );
  }

  const upsert = [...sourceByName.values()];
  const remove = [...targetByName.values()].filter(
    (ruleset) => !sourceByName.has(ruleset.name),
  );

  return { upsert, remove };
}

export function hasCentralRenovatePreset(path, content, preset) {
  if (!content) {
    return false;
  }

  if (path === "package.json") {
    try {
      const packageJson = JSON.parse(content);
      return JSON.stringify(packageJson.renovate ?? {}).includes(preset);
    } catch {
      return false;
    }
  }

  return content.includes(preset);
}

export async function mergeManagedFile({ base, current, incoming }) {
  if (current === incoming) {
    return { content: incoming, conflict: false };
  }
  if (current === base) {
    return { content: incoming, conflict: false };
  }
  if (incoming === base) {
    return { content: current, conflict: false };
  }

  const temporaryDirectory = await mkdtemp(
    join(tmpdir(), "payloadbay-baseline-"),
  );
  const currentPath = join(temporaryDirectory, "current");
  const basePath = join(temporaryDirectory, "base");
  const incomingPath = join(temporaryDirectory, "incoming");

  try {
    await Promise.all([
      writeFile(currentPath, current),
      writeFile(basePath, base),
      writeFile(incomingPath, incoming),
    ]);

    try {
      const { stdout } = await execFileAsync("git", [
        "merge-file",
        "-p",
        currentPath,
        basePath,
        incomingPath,
      ]);
      return { content: stdout, conflict: false };
    } catch (error) {
      if (error.code === 1) {
        return { content: incoming, conflict: true };
      }
      throw error;
    }
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

class GitHubApi {
  constructor(token, dryRun) {
    this.token = token;
    this.dryRun = dryRun;
  }

  async request(path, options = {}) {
    const response = await fetch(`https://api.github.com${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: options.accept ?? "application/vnd.github+json",
        Authorization: `Bearer ${this.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "payloadbay-repository-baseline",
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (options.allowNotFound && response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const details = await response.text();
      throw new Error(
        `${options.method ?? "GET"} ${path} failed with ${response.status}: ${details}`,
      );
    }

    if (response.status === 204) {
      return null;
    }
    return response.json();
  }

  async paginate(path) {
    const results = [];
    let page = 1;
    while (true) {
      const separator = path.includes("?") ? "&" : "?";
      const response = await this.request(
        `${path}${separator}per_page=100&page=${page}`,
      );
      results.push(...response);
      if (response.length < 100) {
        return results;
      }
      page += 1;
    }
  }

  async mutate(path, options) {
    if (this.dryRun) {
      return null;
    }
    return this.request(path, options);
  }
}

function encodePath(path) {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

async function getRepositoryFile(api, owner, repository, path, ref) {
  const file = await api.request(
    `/repos/${owner}/${repository}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`,
    { allowNotFound: true },
  );
  if (!file || Array.isArray(file) || file.type !== "file") {
    return null;
  }
  return Buffer.from(file.content.replaceAll("\n", ""), "base64").toString();
}

async function getRef(api, owner, repository, branch) {
  return api.request(
    `/repos/${owner}/${repository}/git/ref/heads/${encodePath(branch)}`,
    { allowNotFound: true },
  );
}

async function createCommit(
  api,
  { owner, repository, branch, changes, message, force = false },
) {
  if (api.dryRun) {
    return { dryRun: true };
  }

  const ref = await getRef(api, owner, repository, branch);
  if (!ref) {
    throw new Error(`${owner}/${repository} has no branch named ${branch}`);
  }

  const parentSha = ref.object.sha;
  const parent = await api.request(
    `/repos/${owner}/${repository}/git/commits/${parentSha}`,
  );
  const treeEntries = [];

  for (const change of changes) {
    if (change.content === null) {
      treeEntries.push({
        path: change.path,
        mode: "100644",
        type: "blob",
        sha: null,
      });
      continue;
    }

    const blob = await api.request(`/repos/${owner}/${repository}/git/blobs`, {
      method: "POST",
      body: {
        content: Buffer.from(change.content).toString("base64"),
        encoding: "base64",
      },
    });
    treeEntries.push({
      path: change.path,
      mode: "100644",
      type: "blob",
      sha: blob.sha,
    });
  }

  const tree = await api.request(`/repos/${owner}/${repository}/git/trees`, {
    method: "POST",
    body: {
      base_tree: parent.tree.sha,
      tree: treeEntries,
    },
  });
  const commit = await api.request(
    `/repos/${owner}/${repository}/git/commits`,
    {
      method: "POST",
      body: {
        message,
        tree: tree.sha,
        parents: [parentSha],
      },
    },
  );
  await api.request(
    `/repos/${owner}/${repository}/git/refs/heads/${encodePath(branch)}`,
    {
      method: "PATCH",
      body: { sha: commit.sha, force },
    },
  );
  return commit;
}

async function synchronizeLabels(api, owner, repository, desiredLabels) {
  const current = await api.paginate(`/repos/${owner}/${repository}/labels`);
  const plan = planLabelChanges(current, desiredLabels);

  for (const label of plan.create) {
    console.log(`  label + ${label.name}`);
    await api.mutate(`/repos/${owner}/${repository}/labels`, {
      method: "POST",
      body: label,
    });
  }
  for (const label of plan.update) {
    console.log(`  label ~ ${label.name}`);
    await api.mutate(
      `/repos/${owner}/${repository}/labels/${encodeURIComponent(label.name)}`,
      {
        method: "PATCH",
        body: {
          new_name: label.name,
          color: label.color,
          description: label.description,
        },
      },
    );
  }
  if (plan.unmanaged.length > 0) {
    console.log(`  unmanaged labels: ${plan.unmanaged.join(", ")}`);
  }
}

async function synchronizeAutolinks(
  api,
  owner,
  repository,
  desiredAutolinks,
  managedPrefixes,
) {
  const current = await api.paginate(`/repos/${owner}/${repository}/autolinks`);
  const plan = planAutolinkChanges(current, desiredAutolinks, managedPrefixes);

  for (const autolink of plan.create) {
    console.log(`  autolink + ${autolink.key_prefix}`);
    await api.mutate(`/repos/${owner}/${repository}/autolinks`, {
      method: "POST",
      body: autolink,
    });
  }
  for (const replacement of plan.replace) {
    console.log(`  autolink ~ ${replacement.desired.key_prefix}`);
    await api.mutate(
      `/repos/${owner}/${repository}/autolinks/${replacement.current.id}`,
      { method: "DELETE" },
    );
    await api.mutate(`/repos/${owner}/${repository}/autolinks`, {
      method: "POST",
      body: replacement.desired,
    });
  }
  for (const autolink of plan.remove) {
    console.log(`  autolink - ${autolink.key_prefix}`);
    await api.mutate(`/repos/${owner}/${repository}/autolinks/${autolink.id}`, {
      method: "DELETE",
    });
  }
  if (plan.unmanaged.length > 0) {
    console.log(
      `  unmanaged autolinks: ${plan.unmanaged
        .map((autolink) => autolink.key_prefix)
        .join(", ")}`,
    );
  }
}

async function synchronizeSettings(
  api,
  owner,
  repository,
  currentRepository,
  desiredSettings,
) {
  const applicableSettings = { ...desiredSettings };
  let effectiveDefaultBranch = currentRepository.default_branch;

  if (
    desiredSettings.default_branch &&
    desiredSettings.default_branch !== currentRepository.default_branch
  ) {
    const desiredRef = await getRef(
      api,
      owner,
      repository,
      desiredSettings.default_branch,
    );
    if (desiredRef) {
      effectiveDefaultBranch = desiredSettings.default_branch;
    } else {
      delete applicableSettings.default_branch;
      console.log(
        `  warning: cannot select missing default branch ${desiredSettings.default_branch}`,
      );
    }
  }

  if (!repositorySettingsDiffer(currentRepository, applicableSettings)) {
    return effectiveDefaultBranch;
  }
  console.log("  repository merge settings differ");
  await api.mutate(`/repos/${owner}/${repository}`, {
    method: "PATCH",
    body: applicableSettings,
  });
  return effectiveDefaultBranch;
}

async function synchronizeEnvironments(
  api,
  owner,
  repository,
  declarations = [],
) {
  if (!Array.isArray(declarations))
    throw new Error('managedEnvironments must be an array');
  const changes = [];
  const names = new Set();
  for (const declaration of declarations) {
    if (
      !declaration ||
      typeof declaration !== 'object' ||
      Array.isArray(declaration) ||
      Object.keys(declaration).some(
        (key) =>
          !['name', 'repositories', 'reviewers', 'preventSelfReview'].includes(
            key,
          ),
      )
    ) {
      throw new Error('Unknown or invalid managed environment policy field');
    }
    if (
      !Array.isArray(declaration.repositories) ||
      declaration.repositories.length < 1 ||
      !declaration.repositories.every(
        (name) => typeof name === 'string' && /^[A-Za-z0-9_.-]+$/.test(name),
      )
    ) {
      throw new Error(
        'Environment eligibility must list exact repository names',
      );
    }
    if (!declaration.repositories.includes(repository)) continue;
    if (
      typeof declaration.name !== 'string' ||
      !declaration.name.trim().length ||
      declaration.name.length > 255 ||
      /[\u0000-\u001f]/.test(declaration.name)
    ) {
      throw new Error('Invalid managed environment name');
    }
    const key = declaration.name.toLowerCase();
    if (names.has(key))
      throw new Error('Duplicate managed environment declaration');
    names.add(key);
    if (
      typeof declaration.preventSelfReview !== 'boolean' ||
      !Array.isArray(declaration.reviewers) ||
      declaration.reviewers.length < 1 ||
      declaration.reviewers.length > 6
    ) {
      throw new Error(
        'Protected environments require an explicit review policy',
      );
    }
    const reviewers = [];
    for (const reviewer of declaration.reviewers) {
      if (
        !reviewer ||
        typeof reviewer !== 'object' ||
        Array.isArray(reviewer) ||
        Object.keys(reviewer).some(
          (key) => !['type', 'id', 'login'].includes(key),
        )
      ) {
        throw new Error('Unknown or invalid environment reviewer field');
      }
      if (
        reviewer.type !== 'User' ||
        !Number.isSafeInteger(reviewer.id) ||
        reviewer.id < 1 ||
        typeof reviewer.login !== 'string' ||
        !/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(reviewer.login)
      ) {
        throw new Error(
          'Environment reviewers require a declared user login and immutable ID',
        );
      }
      const identity = await api.request(
        `/users/${encodeURIComponent(reviewer.login)}`,
      );
      if (identity.id !== reviewer.id)
        throw new Error(
          `Environment reviewer identity changed: ${reviewer.login}`,
        );
      if (reviewers.some((current) => current.id === reviewer.id))
        throw new Error('Duplicate environment reviewer');
      reviewers.push({ type: 'User', id: reviewer.id });
    }
    reviewers.sort((left, right) => left.id - right.id);
    const path = `/repos/${owner}/${repository}/environments/${encodeURIComponent(declaration.name)}`;
    const current = await api.request(path, { allowNotFound: true });
    const rules = current?.protection_rules ?? [];
    const reviewRule = rules.find((rule) => rule.type === 'required_reviewers');
    const heldReviewers = (reviewRule?.reviewers ?? [])
      .map((entry) => ({ type: entry.type, id: entry.reviewer.id }))
      .sort((left, right) => left.id - right.id);
    if (
      current &&
      JSON.stringify(heldReviewers) === JSON.stringify(reviewers) &&
      Boolean(reviewRule?.prevent_self_review) === declaration.preventSelfReview
    )
      continue;
    if (
      rules.some(
        (rule) =>
          !['required_reviewers', 'wait_timer', 'branch_policy'].includes(
            rule.type,
          ),
      )
    ) {
      throw new Error(
        `Unsupported protection rule in managed environment ${declaration.name}; existing policy preserved`,
      );
    }
    changes.push({
      path,
      name: declaration.name,
      body: {
        reviewers,
        prevent_self_review: declaration.preventSelfReview,
        wait_timer:
          rules.find((rule) => rule.type === 'wait_timer')?.wait_timer ?? 0,
        deployment_branch_policy: current?.deployment_branch_policy ?? null,
      },
    });
  }
  // Resolve and validate every eligible identity before making environment writes.
  for (const change of changes) {
    console.log(`  environment reviewer policy differs: ${change.name}`);
    await api.mutate(change.path, { method: 'PUT', body: change.body });
  }
}

async function loadDetailedRulesets(api, owner, repository) {
  const summaries = await api.paginate(
    `/repos/${owner}/${repository}/rulesets`,
  );
  return Promise.all(
    summaries.map((ruleset) =>
      api.request(`/repos/${owner}/${repository}/rulesets/${ruleset.id}`),
    ),
  );
}

async function synchronizeRulesets({
  api,
  owner,
  repository,
  desiredRulesets,
  prefix,
  appId,
  allowDeployKeyBypass = false,
  config = {},
}) {
  const targetRulesets = await loadDetailedRulesets(api, owner, repository);
  const plan = planRulesetChanges(desiredRulesets, targetRulesets, prefix);
  const targetByName = new Map(
    targetRulesets.map((ruleset) => [ruleset.name, ruleset]),
  );

  for (const sourceRuleset of plan.upsert) {
    const targetRuleset = targetByName.get(sourceRuleset.name);
    const desired = normalizeRuleset(
      sourceRuleset,
      rulesetNormalizeOptions(config, sourceRuleset.name, {
        appId,
        injectAppBypass: true,
        allowDeployKeyBypass,
        requiredChecks: repositoryRequiredChecks(config, repository),
      }),
    );
    if (targetRuleset) {
      const current = normalizeRuleset(
        targetRuleset,
        rulesetNormalizeOptions(config, sourceRuleset.name, {
          appId,
          injectAppBypass: true,
        }),
      );
      if (rulesetsEqual(current, desired)) {
        continue;
      }
      console.log(`  ruleset ~ ${desired.name}`);
      await api.mutate(
        `/repos/${owner}/${repository}/rulesets/${targetRuleset.id}`,
        { method: "PUT", body: desired },
      );
    } else {
      console.log(`  ruleset + ${desired.name}`);
      await api.mutate(`/repos/${owner}/${repository}/rulesets`, {
        method: "POST",
        body: desired,
      });
    }
  }

  for (const ruleset of plan.remove) {
    console.log(`  ruleset - ${ruleset.name}`);
    await api.mutate(`/repos/${owner}/${repository}/rulesets/${ruleset.id}`, {
      method: "DELETE",
    });
  }
}

async function loadLocalBaseline(config, moduleContract, repositoryName) {
  const files = new Map();
  for (const path of selectManagedFilePaths(config, repositoryName)) {
    files.set(path, await readFile(resolve(repositoryRoot, path), "utf8"));
  }
  for (const file of moduleContract.files) {
    files.set(
      file.target,
      await readFile(resolve(repositoryRoot, file.source), "utf8"),
    );
  }
  return files;
}

function serializeState(sourceCommit, baselineFiles, autolinks) {
  return `${JSON.stringify(
    {
      schemaVersion: 2,
      sourceCommit,
      autolinks: autolinks.map(normalizeAutolink),
      files: Object.fromEntries(
        [...baselineFiles.entries()].map(([path, content]) => [
          path,
          {
            hash: hashContent(content),
            content: Buffer.from(content).toString("base64"),
          },
        ]),
      ),
    },
    null,
    2,
  )}\n`;
}

function parseState(content) {
  if (!content) {
    return null;
  }
  const state = JSON.parse(content);
  if (
    ![1, 2].includes(state.schemaVersion) ||
    typeof state.files !== "object"
  ) {
    throw new Error("Unsupported baseline state format");
  }
  state.autolinks ??= [];
  return state;
}

export async function planFileSynchronization({
  api,
  owner,
  repository,
  branch,
  config,
  baselineFiles,
  sourceCommit,
}) {
  const currentStateContent = await getRepositoryFile(
    api,
    owner,
    repository,
    config.statePath,
    branch,
  );
  const state = parseState(currentStateContent);
  const changes = [];
  const conflicts = [];

  for (const [path, incoming] of baselineFiles) {
    const current = await getRepositoryFile(
      api,
      owner,
      repository,
      path,
      branch,
    );
    const previous = state?.files?.[path];

    if (current === null) {
      changes.push({ path, content: incoming });
      continue;
    }
    if (!previous) {
      if (current !== incoming) {
        conflicts.push(path);
        changes.push({ path, content: incoming });
      }
      continue;
    }

    const base = Buffer.from(previous.content, "base64").toString();
    const merged = await mergeManagedFile({ base, current, incoming });
    if (merged.conflict) {
      conflicts.push(path);
    }
    if (merged.content !== current) {
      changes.push({ path, content: merged.content });
    }
  }

  for (const [path, previous] of Object.entries(state?.files ?? {})) {
    if (baselineFiles.has(path)) {
      continue;
    }
    const current = await getRepositoryFile(
      api,
      owner,
      repository,
      path,
      branch,
    );
    if (current === null) {
      continue;
    }
    const base = Buffer.from(previous.content, "base64").toString();
    if (current === base) {
      changes.push({ path, content: null });
    } else {
      conflicts.push(path);
      changes.push({ path, content: null });
    }
  }

  const baselineChanged =
    !state ||
    [...baselineFiles.entries()].some(
      ([path, content]) => state.files?.[path]?.hash !== hashContent(content),
    ) ||
    Object.keys(state.files).some((path) => !baselineFiles.has(path)) ||
    JSON.stringify(state.autolinks) !==
      JSON.stringify(config.autolinks.map(normalizeAutolink));

  if (baselineChanged) {
    changes.push({
      path: config.statePath,
      content: serializeState(sourceCommit, baselineFiles, config.autolinks),
    });
  }

  return { changes, conflicts };
}

async function planRenovateBootstrap({
  api,
  owner,
  repository,
  branch,
  renovate,
}) {
  const found = [];
  for (const path of renovate.configPaths) {
    const content = await getRepositoryFile(
      api,
      owner,
      repository,
      path,
      branch,
    );
    if (content !== null && path === "package.json") {
      try {
        const packageJson = JSON.parse(content);
        if (packageJson.renovate !== undefined) {
          found.push({ path, content });
        }
      } catch {
        console.log(`  warning: ${path} is not valid JSON`);
      }
    } else if (content !== null) {
      found.push({ path, content });
    }
  }

  if (found.length === 0) {
    return {
      changes: [
        {
          path: renovate.bootstrapPath,
          content: `${JSON.stringify(
            {
              $schema: "https://docs.renovatebot.com/renovate-schema.json",
              extends: [renovate.preset],
            },
            null,
            2,
          )}\n`,
        },
      ],
      warning: null,
    };
  }

  const usesPreset = found.some(({ path, content }) =>
    hasCentralRenovatePreset(path, content, renovate.preset),
  );
  return {
    changes: [],
    warning: usesPreset
      ? null
      : `Renovate config does not extend ${renovate.preset}`,
  };
}

async function createOrUpdateConflictPullRequest({
  api,
  owner,
  repository,
  defaultBranch,
  syncBranch,
  changes,
  conflicts,
}) {
  console.log(`  conflict PR required for: ${conflicts.join(", ")}`);
  if (api.dryRun) {
    return;
  }

  const defaultRef = await getRef(api, owner, repository, defaultBranch);
  const syncRef = await getRef(api, owner, repository, syncBranch);
  if (syncRef) {
    await api.request(
      `/repos/${owner}/${repository}/git/refs/heads/${encodePath(syncBranch)}`,
      {
        method: "PATCH",
        body: { sha: defaultRef.object.sha, force: true },
      },
    );
  } else {
    await api.request(`/repos/${owner}/${repository}/git/refs`, {
      method: "POST",
      body: {
        ref: `refs/heads/${syncBranch}`,
        sha: defaultRef.object.sha,
      },
    });
  }

  await createCommit(api, {
    owner,
    repository,
    branch: syncBranch,
    changes,
    message: "chore: synchronize repository baseline",
    force: true,
  });

  const pulls = await api.request(
    `/repos/${owner}/${repository}/pulls?state=open&head=${encodeURIComponent(`${owner}:${syncBranch}`)}&base=${encodeURIComponent(defaultBranch)}`,
  );
  const body = [
    "The central Payload Bay repository baseline could not be merged automatically.",
    "",
    "Conflicting managed paths:",
    "",
    ...conflicts.map((path) => `- \`${path}\``),
    "",
    "Resolve the repository-specific changes against the current baseline, then merge this pull request.",
  ].join("\n");

  if (pulls.length === 0) {
    const pull = await api.request(`/repos/${owner}/${repository}/pulls`, {
      method: "POST",
      body: {
        title: "chore: synchronize repository baseline",
        head: syncBranch,
        base: defaultBranch,
        body,
      },
    });
    await api.request(
      `/repos/${owner}/${repository}/issues/${pull.number}/labels`,
      {
        method: "POST",
        body: { labels: ["maintenance", "area:infrastructure"] },
      },
    );
  } else {
    await api.request(
      `/repos/${owner}/${repository}/pulls/${pulls[0].number}`,
      {
        method: "PATCH",
        body: {
          title: "chore: synchronize repository baseline",
          body,
        },
      },
    );
  }
}

function parseArguments(arguments_) {
  const result = {
    dryRun: false,
    repository: null,
  };
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--dry-run") {
      result.dryRun = true;
    } else if (argument === "--repository") {
      result.repository = arguments_[index + 1];
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }
  return result;
}

async function main() {
  const arguments_ = parseArguments(process.argv.slice(2));
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN is required");
  }

  const [config, desiredLabels] = await Promise.all([
    readFile(baselineConfigPath, "utf8").then(JSON.parse),
    readFile(labelsPath, "utf8").then(JSON.parse),
  ]);
  deployKeyBypassAllowed(config, config.sourceRepository);
  const api = new GitHubApi(token, arguments_.dryRun);
  const owner = config.organization;
  const sourceRepositoryName = config.sourceRepository;
  const organization = await api.request(`/orgs/${owner}`);
  const sourceCommit = (
    await getRef(api, owner, sourceRepositoryName, config.sourceBranch)
  ).object.sha;
  if (!config.repositorySettings) {
    throw new Error("Baseline manifest must declare repositorySettings");
  }
  const desiredSettings = portableRepositorySettings(config.repositorySettings);
  const sourceRulesets = await loadDetailedRulesets(
    api,
    owner,
    sourceRepositoryName,
  );
  const repositories = selectRepositories(
    await api.paginate(`/orgs/${owner}/repos?type=all`),
    config,
    arguments_.repository,
  );

  if (arguments_.repository && repositories.length === 0) {
    throw new Error(
      `Repository ${arguments_.repository} was not found or is excluded`,
    );
  }

  console.log(
    `${arguments_.dryRun ? "Dry-running" : "Synchronizing"} ${repositories.length} repositories`,
  );

  const failures = [];
  for (const repository of repositories) {
    console.log(`\n${owner}/${repository.name}`);
    try {
      const currentRepository = await api.request(
        `/repos/${owner}/${repository.name}`,
      );
      await synchronizeLabels(api, owner, repository.name, desiredLabels);
      await synchronizeAutolinks(
        api,
        owner,
        repository.name,
        config.autolinks,
        config.managedAutolinkPrefixes,
      );
      const targetBranch = await synchronizeSettings(
        api,
        owner,
        repository.name,
        currentRepository,
        desiredSettings,
      );

      await synchronizeEnvironments(
        api, owner, repository.name, config.managedEnvironments,
      );

      if (repository.name === sourceRepositoryName) {
        continue;
      }
      if (!targetBranch) {
        console.log("  skipped files: repository has no default branch");
        continue;
      }

      const declarationContent = await getRepositoryFile(
        api,
        owner,
        repository.name,
        config.moduleConfigPath,
        targetBranch,
      );
      let moduleContract = resolveModuleContract([]);
      if (declarationContent !== null) {
        let declaration;
        try {
          declaration = JSON.parse(declarationContent);
        } catch {
          throw new Error(`${config.moduleConfigPath} is invalid JSON`);
        }
        const modules = resolveRepositoryModules(config, declaration);
        moduleContract = resolveModuleContract(modules);
        const packageContent = await getRepositoryFile(
          api,
          owner,
          repository.name,
          "package.json",
          targetBranch,
        );
        const packageErrors = validateModulePackage(
          packageContent,
          moduleContract,
        );
        if (packageErrors.length > 0) {
          console.log(
            `  module package update required: ${packageErrors.join("; ")}`,
          );
          await requestModuleApplication(
            api,
            owner,
            sourceRepositoryName,
            config.sourceBranch,
            repository.name,
          );
          continue;
        }
      }

      const desiredRulesets = [
        ...sourceRulesets,
        ...moduleContract.rulesets,
      ];

      const filePlan = await planFileSynchronization({
        api,
        owner,
        repository: repository.name,
        branch: targetBranch,
        config,
        baselineFiles: await loadLocalBaseline(
          config,
          moduleContract,
          repository.name,
        ),
        sourceCommit,
      });
      const renovatePlan = await planRenovateBootstrap({
        api,
        owner,
        repository: repository.name,
        branch: targetBranch,
        renovate: config.renovate,
      });
      if (renovatePlan.warning) {
        console.log(`  warning: ${renovatePlan.warning}`);
      }
      const changes = [...filePlan.changes, ...renovatePlan.changes];
      if (changes.length === 0) {
        console.log("  files are current");
      } else if (filePlan.conflicts.length > 0) {
        await createOrUpdateConflictPullRequest({
          api,
          owner,
          repository: repository.name,
          defaultBranch: targetBranch,
          syncBranch: config.syncBranch,
          changes,
          conflicts: filePlan.conflicts,
        });
        continue;
      } else {
        console.log(`  direct baseline commit (${changes.length} paths)`);
        await createCommit(api, {
          owner,
          repository: repository.name,
          branch: targetBranch,
          changes,
          message: "chore: synchronize repository baseline",
        });
      }

      if (!(repository.private && organization.plan?.name === "free")) {
        await synchronizeRulesets({
          api,
          owner,
          repository: repository.name,
          desiredRulesets,
          prefix: config.rulesetPrefix,
          appId: process.env.BASELINE_APP_ID,
          allowDeployKeyBypass: deployKeyBypassAllowed(config, repository.name),
          config,
        });
      } else {
        console.log(
          "  warning: rulesets are unavailable for this private repository on GitHub Free",
        );
      }
    } catch (error) {
      failures.push({ repository: repository.name, error });
      console.error(`  failed: ${error.message}`);
    }
  }

  if (failures.length > 0) {
    console.error("\nFailures:");
    for (const failure of failures) {
      console.error(`- ${failure.repository}: ${failure.error.message}`);
    }
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
