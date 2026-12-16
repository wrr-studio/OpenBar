// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 MF DEV, Adrian and the Openbar contributors

// Settings › Get started: the page the first launch opens (#168). It is about
// agent sessions first: which agents Openbar found, what each needs, and how
// to open the island and answer from the keyboard.

import { invoke } from "@tauri-apps/api/core";
import { Keyboard } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { t, useLocale } from "../i18n";
import { ProviderMark } from "../sessions/glyphs";
import { HOOK_AGENTS, PROVIDER_NAMES } from "../sessions/types";
import { inTauri } from "../shared/bridge";
import { IslandShortcut } from "./IslandShortcut";
import {
  AGENT_HINT,
  AGENT_PREF,
  AgentState,
  type AgentHooksStatus,
  useCodexStatus,
  useHooks,
} from "./SessionsSettings";
import { useSettings } from "./state";
import { T } from "./strings";
import { Button, Group, Page, Row, Status } from "./ui";

/** Gemini CLI, Copilot CLI, OpenCode and Cursor, as the service finds them on this PC. */
function useOtherAgents(): AgentHooksStatus[] | null {
  const [statuses, setStatuses] = useState<AgentHooksStatus[] | null>(null);
  const refresh = useCallback(async () => {
    setStatuses(
      inTauri
        ? await invoke<AgentHooksStatus[]>("sessions_agent_hooks_status")
        : HOOK_AGENTS.map((agent) => ({ agent, state: "missing" as const, present: agent !== "cursor" })),
    );
  }, []);
  useEffect(() => {
    void refresh();
    // The person may install an agent while this page is open.
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);
  return statuses;
}

export function GetStartedSettings() {
  useLocale();
  const prefs = useSettings((s) => s.prefs.sessions);
  const hooks = useHooks();
  const codex = useCodexStatus();
  const others = useOtherAgents();

  const claude = !hooks.status ? null : hooks.status.error ? (
    <Status tone="warn">{T.sessions.hooksProblem}</Status>
  ) : hooks.status.installed ? (
    <Status tone="ok">{T.sessions.hooksOn}</Status>
  ) : hooks.status.stale ? (
    <Status tone="warn">{T.sessions.hooksStale}</Status>
  ) : (
    <Status tone="off">{T.sessions.hooksOff}</Status>
  );

  return (
    <Page title={T.nav.start} lead={t("windows.settings.start.lead")}>
      <Group title={t("windows.settings.start.agents")}>
        <Row
          title={t("windows.settings.claudeCode")}
          caption={
            <>
              {hooks.status?.installed ? T.sessions.claudeOnCaption : T.sessions.claudeOffCaption}
              {hooks.error ? <div className="st-error">{hooks.error}</div> : null}
              {hooks.status?.error ? <div className="st-error">{hooks.status.error}</div> : null}
            </>
          }
        >
          <span className="st-agent-mark" aria-hidden>
            <ProviderMark provider="claude" size={14} />
          </span>
          {claude}
          {hooks.status?.installed ? null : (
            <Button accent onClick={hooks.install} busy={hooks.busy} disabled={!hooks.status}>
              {hooks.status?.stale ? T.sessions.update : T.sessions.install}
            </Button>
          )}
        </Row>
        <Row title={t("windows.settings.codex")} caption={T.sessions.codexCaption} disabled={codex === "notFound"}>
          <span className="st-agent-mark" aria-hidden>
            <ProviderMark provider="codex" size={14} />
          </span>
          {codex === "connected" ? (
            <Status tone="ok">{T.sessions.codexConnected}</Status>
          ) : codex === "notRunning" ? (
            <Status tone="off">{T.sessions.codexNotRunning}</Status>
          ) : codex === "notFound" ? (
            <Status tone="off">{T.sessions.codexNotFound}</Status>
          ) : null}
        </Row>
        {HOOK_AGENTS.map((agent) => {
          const status = others?.find((s) => s.agent === agent);
          return (
            <Row
              key={agent}
              title={PROVIDER_NAMES[agent]}
              caption={t(AGENT_HINT[agent])}
              disabled={!!status && !status.present}
            >
              <span className="st-agent-mark" aria-hidden>
                <ProviderMark provider={agent} size={14} />
              </span>
              {status ? <AgentState status={status} shown={prefs[AGENT_PREF[agent]]} /> : null}
            </Row>
          );
        })}
      </Group>

      <Group title={t("windows.settings.start.island")}>
        <IslandShortcut />
        <Row
          icon={Keyboard}
          title={t("windows.settings.start.keys")}
          caption={t("windows.settings.start.keysCaption")}
        />
      </Group>
    </Page>
  );
}
