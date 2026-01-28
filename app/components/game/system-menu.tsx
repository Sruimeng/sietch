import { useDeleteSession } from '@/hooks/useSession';
import { exportSession, importSession } from '@/services/data-export';
import { Dialog } from '@sruim/nexus-design';
import { useRef } from 'react';

interface SystemMenuProps {
  sessionId: string;
  open: boolean;
  onClose: () => void;
}

interface MenuButtonProps {
  onClick: () => void;
  icon: string;
  label: string;
  variant: 'primary' | 'success' | 'purple' | 'danger';
}

function MenuButton({ onClick, icon, label, variant }: MenuButtonProps) {
  const variantStyles: Record<string, string> = {
    primary:
      'from-blue-600/20 to-blue-700/20 hover:from-blue-600/30 hover:to-blue-700/30 border-blue-500/20 text-blue-300',
    success:
      'from-emerald-600/20 to-emerald-700/20 hover:from-emerald-600/30 hover:to-emerald-700/30 border-emerald-500/20 text-emerald-300',
    purple:
      'from-purple-600/20 to-purple-700/20 hover:from-purple-600/30 hover:to-purple-700/30 border-purple-500/20 text-purple-300',
    danger:
      'from-red-600/20 to-red-700/20 hover:from-red-600/30 hover:to-red-700/30 border-red-500/20 text-red-300',
  };

  return (
    <button
      onClick={onClick}
      className={`
        w-full px-4 py-3 rounded-xl
        bg-gradient-to-r ${variantStyles[variant]}
        border backdrop-blur-sm
        flex items-center gap-3
        transition-all duration-200
        hover:scale-[1.02] active:scale-[0.98]
      `}
    >
      <span className={`${icon} w-5 h-5`} />
      <span className="font-medium">{label}</span>
    </button>
  );
}

export function SystemMenu({ sessionId, open, onClose }: SystemMenuProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { deleteSession } = useDeleteSession();

  const handleExport = async () => {
    await exportSession(sessionId);
    onClose();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newId = await importSession(file);
    window.location.href = `/game/${newId}`;
  };

  const handleDelete = async () => {
    if (!confirm('Delete this save? This cannot be undone.')) return;
    await deleteSession(sessionId);
    window.location.href = '/';
  };

  const handleNewAdventure = () => {
    if (!confirm('Start a new adventure? Current progress will be lost.')) return;
    window.location.href = '/';
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <div className="animate-scale-in min-w-[340px] glass-card rounded-2xl p-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white/5 p-2">
              <span className="i-lucide-settings h-5 w-5 text-white/70" />
            </div>
            <h2 className="text-xl text-white font-bold">System Menu</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 transition-colors hover:bg-white/5">
            <span className="i-lucide-x h-5 w-5 text-white/50" />
          </button>
        </div>

        {/* Menu Items */}
        <div className="flex flex-col gap-2">
          <MenuButton
            onClick={handleNewAdventure}
            icon="i-lucide-compass"
            label="New Adventure"
            variant="primary"
          />

          <MenuButton
            onClick={handleExport}
            icon="i-lucide-download"
            label="Export Save"
            variant="success"
          />

          <MenuButton
            onClick={() => fileInputRef.current?.click()}
            icon="i-lucide-upload"
            label="Import Save"
            variant="purple"
          />

          <div className="my-2 h-px bg-white/5" />

          <MenuButton
            onClick={handleDelete}
            icon="i-lucide-trash-2"
            label="Delete Save"
            variant="danger"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImport}
          />
        </div>

        {/* Footer hint */}
        <p className="mt-4 text-center text-xs text-white/30">Press ESC to close</p>
      </div>
    </Dialog>
  );
}
