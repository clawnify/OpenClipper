import { useEffect, useRef, useState } from "react";
import { Upload as UploadIcon, Link2, Loader2, Plus, Scissors, Trash2, Film, FolderOpen, CircleDot, Clock } from "lucide-react";
import * as tus from "tus-js-client";
import { api, bytes, clock, LANGUAGES, type Source } from "./api";
import {
  badge,
  btnGhost,
  btnIcon,
  btnPrimary,
  btnSecondary,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Kbd,
  fieldLabel,
  segItem,
  segTrack,
  Toolbar,
  Tooltip,
} from "./ui";

const STATUS: Record<Source["status"], { label: string; tone: string }> = {
  uploading: { label: "Uploading", tone: "bg-info-tint text-info" },
  processing: { label: "Processing", tone: "bg-info-tint text-info" },
  preparing: { label: "Preparing", tone: "bg-info-tint text-info" },
  ready: { label: "Ready", tone: "bg-success-tint text-success" },
  failed: { label: "Failed", tone: "bg-danger-tint text-danger" },
};

export function StatusBadge({ status }: { status: Source["status"] }) {
  const s = STATUS[status];
  return <span className={`${badge} ${s.tone}`}>{s.label}</span>;
}

/** A plain click stays in the app; a modified click opens a new tab as a link should. */
export function linkClick(navigate: (to: string) => void, to: string) {
  return (e: React.MouseEvent) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
}

export function SourcesHome({ navigate, onChange }: { navigate: (to: string) => void; onChange: () => void }) {
  const [sources, setSources] = useState<Source[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Source | null>(null);

  const load = () => api.get<Source[]>("/api/sources").then(setSources).catch(() => setSources([]));
  useEffect(() => {
    load();
  }, []);

  const remove = async (s: Source) => {
    setConfirmDel(null);
    await api.send("DELETE", `/api/sources/${s.id}`);
    setSources((cur) => cur?.filter((x) => x.id !== s.id) ?? null);
    onChange();
  };

  const addButton = (
    <button onClick={() => setAdding(true)} className={`${btnPrimary} shrink-0`}>
      <Plus className="w-4 h-4" /> Add video
    </button>
  );

  return (
    <>
      <Toolbar
        title="Videos"
        meta={sources && sources.length > 0 && <span className="text-data text-muted tabular-nums">{sources.length}</span>}
      >
        {sources && sources.length > 0 && addButton}
      </Toolbar>
      <main className="min-h-0 flex-1 overflow-y-auto">
        {sources === null ? (
          // Loading is the shape of the answer: the table's rows.
          <div className="px-4 py-4 space-y-1 md:px-6" aria-label="Loading videos">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-8 rounded-sm bg-surface-sunken animate-pulse" />
            ))}
          </div>
        ) : sources.length === 0 ? (
          <EmptyState
            icon={<Scissors className="w-8 h-8" />}
            title="No videos yet"
            body="Upload a long video (up to 30 GB) or paste a link to one. You'll get clips back in a few minutes."
            action={addButton}
          />
        ) : (
          <>
            <p className="max-w-3xl px-4 pt-4 pb-3 text-body-sm text-muted md:px-6">
              Add a long video — a podcast, tutorial or talk, hours long if you like — and OpenClipper finds the
              moments worth posting and cuts them into captioned vertical clips.
            </p>
            {/* The table runs on the white pane, edge to edge: its header and rules are the only structure. */}
            <div className="overflow-x-auto">
              <table className="w-full text-grid">
                <thead>
                  <tr className="border-y border-border text-left text-label text-muted">
                    <th className="h-8 pl-4 pr-3 font-medium md:pl-6">
                      <span className="inline-flex items-center gap-1.5">
                        <Film aria-hidden className="w-3.5 h-3.5" /> Video
                      </span>
                    </th>
                    <th className="h-8 px-3 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <CircleDot aria-hidden className="w-3.5 h-3.5" /> Status
                      </span>
                    </th>
                    <th className="hidden h-8 px-3 font-medium text-right sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock aria-hidden className="w-3.5 h-3.5" /> Length
                      </span>
                    </th>
                    <th className="hidden h-8 px-3 font-medium text-right sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <Scissors aria-hidden className="w-3.5 h-3.5" /> Clips
                      </span>
                    </th>
                    <th className="h-8 pl-3 pr-4 md:pr-6" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {sources.map((s) => (
                    <tr key={s.id} className="border-b border-rule hover:bg-surface-sunken">
                      <td className="pl-4 pr-3 py-0.5 md:pl-6">
                        <a
                          href={`/videos/${s.id}`}
                          onClick={linkClick(navigate, `/videos/${s.id}`)}
                          className="flex items-center gap-2 font-medium hover:underline"
                        >
                          <Film aria-hidden className="w-4 h-4 text-faint shrink-0" />
                          <span className="truncate max-w-40 sm:max-w-md">{s.name}</span>
                        </a>
                      </td>
                      <td className="px-3 py-0.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="hidden px-3 py-0.5 text-right tabular-nums text-muted sm:table-cell">
                        {s.duration ? clock(s.duration) : "—"}
                      </td>
                      <td className="hidden px-3 py-0.5 text-right tabular-nums sm:table-cell">
                        {s.clip_count ? (
                          <>
                            {s.rendered_count}
                            <span className="text-muted"> / {s.clip_count}</span>
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="pl-3 pr-4 py-0.5 text-right md:pr-6">
                        <Tooltip label="Delete video">
                          <button
                            onClick={() => setConfirmDel(s)}
                            className={`${btnIcon} hover:text-danger`}
                            aria-label={`Delete ${s.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </Tooltip>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {adding && <AddVideoDialog onClose={() => setAdding(false)} onAdded={(s) => navigate(`/videos/${s.id}`)} />}
        {confirmDel && (
          <ConfirmDialog
            title={`Delete “${confirmDel.name}”?`}
            body="The video and every clip cut from it are deleted. Downloaded clips on your computer are not affected."
            onConfirm={() => remove(confirmDel)}
            onClose={() => setConfirmDel(null)}
          />
        )}
      </main>
    </>
  );
}

function AddVideoDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (s: Source) => void }) {
  const [mode, setMode] = useState<"file" | "link">("file");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A shared Drive FOLDER link: listed so a video can be picked from it.
  const [folder, setFolder] = useState<{ id: string; name: string; video: boolean }[] | null>(null);
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);
  const [listing, setListing] = useState(false);
  const upload = useRef<tus.Upload | null>(null);
  const busy = progress !== null;
  const isFolderLink = /drive\.google\.com\/.*\/folders\//.test(url);

  useEffect(
    () => () => {
      upload.current?.abort().catch(() => {});
    },
    [],
  );

  // Paste a folder link → list what's in it. The folder is public, so this
  // needs nothing connected.
  const openFolder = async () => {
    setListing(true);
    setError(null);
    setFolder(null);
    setPicked(null);
    try {
      const out = await api.get<{ files: { id: string; name: string; video: boolean }[] }>(
        `/api/drive/folder?url=${encodeURIComponent(url.trim())}`,
      );
      setFolder(out.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setListing(false);
    }
  };

  const start = async () => {
    setError(null);
    try {
      if (mode === "link") {
        setProgress(0);
        const { source } = await api.send<{ source: Source }>("POST", "/api/sources/import", {
          url: picked ? `https://drive.google.com/file/d/${picked.id}/view` : url,
          name: name.trim() || (picked ? picked.name.replace(/\.[^.]+$/, "") : ""),
          language,
        });
        onAdded(source);
        return;
      }
      if (!file) return;
      setProgress(0);
      const { source, upload_url } = await api.send<{ source: Source; upload_url: string }>("POST", "/api/sources/upload", {
        name: name.trim() || file.name.replace(/\.[^.]+$/, ""),
        size: file.size,
        language,
      });
      // Straight from this browser to the media service — resumable, so a
      // dropped connection picks up where it left off instead of restarting.
      await new Promise<void>((resolve, reject) => {
        upload.current = new tus.Upload(file, {
          uploadUrl: upload_url,
          chunkSize: 50 * 1024 * 1024,
          retryDelays: [0, 2000, 5000, 10000, 20000, 30000],
          onProgress: (sent, total) => setProgress(total ? sent / total : 0),
          onSuccess: () => resolve(),
          onError: (err) => reject(err),
        });
        upload.current.start();
      });
      onAdded(source);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const canStart =
    mode === "file" ? !!file : isFolderLink ? !!picked : /^https:\/\/\S+$/.test(url.trim());

  return (
    <Dialog
      title="Add a video"
      icon={<Film className="w-4 h-4" />}
      description="Long is fine — up to 30 GB and 4 hours. The clips are cut on the server; your file never has to fit in the browser."
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose} disabled={busy}>
            Cancel <Kbd>esc</Kbd>
          </button>
          <button className={btnPrimary} onClick={start} disabled={!canStart || busy} data-autofocus>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === "file" ? <UploadIcon className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {busy && mode === "file"
              ? `Uploading ${Math.round((progress ?? 0) * 100)}%`
              : mode === "file"
                ? "Upload"
                : picked
                  ? "Import selected"
                  : "Import"}
          </button>
        </>
      }
    >
      <div className="mt-4 space-y-4">
        {/* Segmented control: the active segment is raised, never filled. */}
        <div role="tablist" className={segTrack}>
          {(["file", "link"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              disabled={busy}
              onClick={() => setMode(m)}
              className={segItem(mode === m)}
            >
              {m === "file" ? "Upload a file" : "From a link"}
            </button>
          ))}
        </div>

        {mode === "file" ? (
          <label className="block">
            <span className={fieldLabel}>Video file</span>
            <input
              type="file"
              accept="video/*,.mkv,.mxf"
              disabled={busy}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-body-sm file:mr-3 file:h-7 file:px-2 file:rounded-sm file:border-0 file:bg-surface-sunken file:text-button file:text-foreground"
            />
            {file && <span className="mt-1 block text-fine text-muted">{bytes(file.size)}</span>}
          </label>
        ) : (
          <label className="block">
            <span className={fieldLabel}>Direct link to the video file</span>
            <input
              type="url"
              value={url}
              disabled={busy}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…/episode-12.mp4"
              className="field mt-1 block"
            />
            <span className="mt-1 block text-fine text-muted">
              A Google Drive link works — a file, or a folder shared with anyone who has the link.
            </span>
            {isFolderLink && !folder && (
              <button className={`${btnSecondary} mt-2`} onClick={openFolder} disabled={listing || busy} type="button">
                {listing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />} Open folder
              </button>
            )}
            {folder && (
              <div className="mt-2">
                <div className={`${fieldLabel} mb-1`}>Pick a video</div>
                <ul className="max-h-52 overflow-y-auto rounded-sm shadow-edge divide-y divide-border">
                  {folder.filter((f) => f.video).map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        disabled={busy}
                        aria-pressed={picked?.id === f.id}
                        onClick={() => setPicked({ id: f.id, name: f.name })}
                        className={`flex w-full items-center gap-2 px-2.5 py-2 text-left text-body-sm ${picked?.id === f.id ? "bg-surface-sunken font-medium" : "hover:bg-surface-sunken"}`}
                      >
                        <Film aria-hidden className="w-4 h-4 shrink-0 text-faint" />
                        <span className="truncate">{f.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {folder.filter((f) => f.video).length === 0 && (
                  <p className="mt-1 text-fine text-muted">No videos in that folder.</p>
                )}
              </div>
            )}
          </label>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
          <label className="block">
            <span className={fieldLabel}>Name</span>
            <input
              value={name}
              disabled={busy}
              onChange={(e) => setName(e.target.value)}
              placeholder={file?.name.replace(/\.[^.]+$/, "") ?? "Episode 12"}
              className="field mt-1 block"
            />
          </label>
          <label className="block">
            <span className={fieldLabel}>Spoken language</span>
            <select
              value={language}
              disabled={busy}
              onChange={(e) => setLanguage(e.target.value)}
              className="field mt-1 block w-auto pr-2"
            >
              {LANGUAGES.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {busy && mode === "file" && (
          <div className="h-1.5 rounded-full bg-surface-sunken overflow-hidden" aria-hidden>
            <div className="h-full bg-primary transition-[width]" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
          </div>
        )}
        {busy && mode === "file" && (
          <p className="text-fine text-muted">Keep this tab open until the upload finishes. Processing continues after you leave.</p>
        )}
        {error && <p className="text-body-sm text-danger">{error}</p>}
      </div>
    </Dialog>
  );
}
