import { createFileRoute } from "@tanstack/solid-router";
import { For, Show, createSignal } from "solid-js";
import { convertBitwardenExport } from "~/services/convert-bitwarden-export";
import { css } from "~/styled-system/css";

export const Route = createFileRoute("/")({ component: RouteComponent });

function RouteComponent() {
  const [file, setFile] = createSignal<File>();
  const [error, setError] = createSignal("");
  const [notices, setNotices] = createSignal<{ name: string; reasons: string[] }[]>([]);
  const [pending, setPending] = createSignal(false);
  const [status, setStatus] = createSignal("");

  async function convert(event: SubmitEvent) {
    event.preventDefault();
    const input = file();

    if (!input || pending()) {
      return;
    }

    setError("");
    setNotices([]);
    setStatus("");
    setPending(true);

    try {
      let json: string;
      try {
        json = new TextDecoder("utf-8", { fatal: true }).decode(await input.arrayBuffer());
      } catch {
        throw new Error("ファイルを読み込めませんでした。");
      }

      const { archive, fileName, itemCount, notices, trashedItemCount } =
        await convertBitwardenExport(json, input.name);
      download(archive, fileName);
      setNotices(notices);
      const excluded = trashedItemCount ? `ゴミ箱の ${trashedItemCount} 件を除外しました。` : "";
      setStatus(`${itemCount} 件を変換しました。ダウンロードを開始しました。${excluded}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "変換できませんでした。");
    } finally {
      setPending(false);
    }
  }

  return (
    <main
      class={css({
        "& :focus-visible": { outline: "2px solid #2155a5", outlineOffset: "3px" },
        background: "#fff",
        border: "1px solid #dce3eb",
        borderRadius: "1rem",
        boxSizing: "border-box",
        marginInline: "auto",
        maxWidth: "38rem",
        padding: "clamp(1.25rem, 5vw, 2.5rem)",
      })}
    >
      <h1
        class={css({
          fontSize: "clamp(1.375rem, 5vw, 2rem)",
          fontWeight: 700,
          lineHeight: "1.35",
          marginBottom: "2rem",
        })}
      >
        Bitwarden から 1Password へ
      </h1>
      <form class={css({ display: "grid", gap: "0.75rem" })} onSubmit={convert}>
        <label class={css({ fontWeight: 600 })} for="bitwarden-file">
          Bitwarden のエクスポートファイル
        </label>
        <p
          class={css({ color: "#465670", fontSize: "0.875rem", overflowWrap: "anywhere" })}
          id="file-format"
        >
          Bitwarden から暗号化なしの JSON 形式でエクスポートしたファイルを選択してください。
        </p>
        <input
          accept=".json,application/json"
          aria-describedby="file-format"
          class={css({
            _file: {
              background: "#e8effa",
              border: 0,
              borderRadius: "0.25rem",
              color: "#223959",
              cursor: "pointer",
              font: "inherit",
              marginInlineEnd: "0.625rem",
              padding: "0.375rem 0.625rem",
            },

            border: "1px solid #8493aa",
            borderRadius: "0.5rem",
            boxSizing: "border-box",
            font: "inherit",
            minWidth: 0,
            padding: "0.625rem",
            width: "100%",
          })}
          disabled={pending()}
          id="bitwarden-file"
          onChange={function (event) {
            setFile(event.currentTarget.files?.[0]);
            setError("");
            setNotices([]);
            setStatus("");
          }}
          required
          type="file"
        />
        <button
          class={css({
            "&:enabled:hover": { background: "#194684" },
            _disabled: { background: "#e4eaf2", color: "#4b5970", cursor: "default" },

            background: "#2155a5",
            border: 0,
            borderRadius: "0.5rem",
            color: "white",
            cursor: "pointer",
            font: "inherit",
            fontWeight: 600,
            marginBlockStart: "0.5rem",
            padding: "0.75rem 1rem",
          })}
          disabled={pending() || !file()}
          type="submit"
        >
          {pending() ? "変換中…" : "1PUX に変換"}
        </button>
        <Show when={error()}>
          <p
            class={css({ color: "#ac2333", fontSize: "0.875rem", overflowWrap: "anywhere" })}
            role="alert"
          >
            {error()}
          </p>
        </Show>
        <div
          class={css({
            "&:has(p:empty)": { marginBlockStart: "-0.75rem" },
            color: "#465670",
            fontSize: "0.875rem",
            overflowWrap: "anywhere",
          })}
          role="status"
        >
          <p>{status()}</p>
          <Show when={notices().length > 0}>
            <p>移行できなかったデータ</p>
            <ul class={css({ listStyleType: "disc", paddingInlineStart: "1.5rem" })}>
              <For each={notices()}>
                {(notice) => (
                  <li>
                    {notice.name}（{notice.reasons.join("、")}）
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </div>
      </form>
    </main>
  );
}

function download(archive: Blob, filename: string) {
  const url = URL.createObjectURL(archive);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // ブラウザーがダウンロードを開始するまで URL を保持する。
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1_000);
  }
}
