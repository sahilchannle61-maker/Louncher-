import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import {ANDROID_CODE_BLUEPRINT} from '../data/androidCode';

interface AndroidCodeViewProps {
  onNotify: (msg: string) => void;
}

export function AndroidCodeView({onNotify}: AndroidCodeViewProps) {
  const [selectedId, setSelectedId] = useState(ANDROID_CODE_BLUEPRINT[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    ANDROID_CODE_BLUEPRINT.find((f) => f.id === selectedId) ?? ANDROID_CODE_BLUEPRINT[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopiedId(activeFile.id);
      onNotify(`Copied ${activeFile.filename}`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 pb-20 pt-8 md:px-10 animate-fade-lift">
      <div className="border-b border-white/10 pb-8">
        <p className="text-xs font-medium text-[#9aa3b2]">
          Android TV production specification
          <span className="mx-2 text-white/25">·</span>
          Room + DataStore + RoleManager
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f4f2ec] [text-wrap:balance] md:text-4xl">
          Android launcher blueprint
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#a6afbe]">
          Copy-ready Kotlin and XML implementation files matching the exact layout state,
          HOME intent filters, non-destructive persistence rules, and public Settings
          intents used in this launcher.
        </p>
      </div>

      {/* File Selector Tabs */}
      <div className="mt-7 flex flex-wrap gap-1.5 rounded-xl bg-white/[0.04] p-1.5 w-fit max-w-full">
        {ANDROID_CODE_BLUEPRINT.map((file) => {
          const active = file.id === activeFile.id;
          return (
            <button
              key={file.id}
              type="button"
              onClick={() => setSelectedId(file.id)}
              className={`tv-focus-ring rounded-lg px-3.5 py-2 font-mono text-xs transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#f4f2ec] text-[#090b10] font-medium'
                  : 'text-[#a6afbe] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {file.filename}
            </button>
          );
        })}
      </div>

      {/* Code Panel */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#0b0e14]/90">
        <div className="flex flex-col gap-3 border-b border-white/8 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-mono text-sm font-medium text-[#f4f2ec]">
              {activeFile.filename}
            </h2>
            <p className="mt-0.5 text-xs text-[#8f98a8]">{activeFile.summary}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="tv-focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-[#f4f2ec] transition-colors hover:bg-white/[0.1] whitespace-nowrap"
          >
            {copiedId === activeFile.id ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedId === activeFile.id ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>

        <pre className="overflow-x-auto p-6 font-mono text-[12.5px] leading-relaxed text-[#dbe2ec]">
          <code>{activeFile.code}</code>
        </pre>
      </div>
    </div>
  );
}
