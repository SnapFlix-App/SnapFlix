"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import useSupabaseUser from "@/hooks/useSupabaseUser";
import { createClient } from "@/utils/supabase/client";
import { signOut } from "@/actions/auth";

const PencilIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </svg>
);

const CloseIcon = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const LogOutIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" x2="9" y1="12" y2="12" />
  </svg>
);

const AVATAR_OPTIONS = [
  { id: "red", src: "/avatars/avatar_red.png", label: "Red" },
  { id: "blue", src: "/avatars/avatar_blue.png", label: "Blue" },
  { id: "yellow", src: "/avatars/avatar_yellow.png", label: "Yellow" },
  { id: "grey", src: "/avatars/avatar_grey.png", label: "Grey" },
];

export default function UserProfileButton() {
  const router = useRouter();
  const { data: user, isLoading, refetch } = useSupabaseUser();
  const supabase = createClient();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [avatarId, setAvatarId] = useState("red");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const u = user as typeof user & { name?: string; avatar_id?: string };
    const emailPrefix = user.email?.split("@")[0] || "user";
    const googleName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined);
    setName(u.name || googleName || emailPrefix);
    setUsername(u.username || emailPrefix);
    setAvatarId(u.avatar_id || "red");
  }, [user]);

  if (isLoading) {
    return <div className="h-8 w-8 animate-pulse rounded-full bg-white/10" />;
  }

  if (!user) {
    return (
      <Link
        href="/auth"
        aria-label="Sign in"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white/75 transition hover:bg-white/25 hover:text-white"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
        </svg>
      </Link>
    );
  }

  const activeAvatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  const handleSave = async (nextAvatarId?: string) => {
    const targetAvatar = nextAvatarId ?? avatarId;
    setSaving(true);
    await supabase
      .from("profiles")
      .update({
        name: name.trim(),
        username: username.trim(),
        avatar_id: targetAvatar,
      } as never)
      .eq("id", user.id);
    setSaving(false);
    setEditing(false);
    refetch();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-white/25 transition hover:scale-105"
        aria-label="Open profile"
      >
        <img src={activeAvatar.src} alt={activeAvatar.label} className="h-full w-full object-cover" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setOpen(false)} />

          <aside className="relative z-10 flex h-dvh w-full max-w-md flex-col border-l border-white/15 bg-[#0b0b0d]/95 p-4 text-white shadow-2xl">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight">Profile</h2>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setEditing(false);
                  }}
                  className="rounded-full p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={activeAvatar.src}
                    alt={activeAvatar.label}
                    className="h-12 w-12 rounded-xl border border-white/25 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">
                      Your Account
                    </p>
                    <p className="truncate text-lg font-bold">{name || username}</p>
                    <p className="truncate text-xs text-white/60">{user.email}</p>
                  </div>
                </div>

                <div className="mt-3.5">
                  <p className="mb-2 text-xs font-semibold text-white/75">Choose Profile Avatar</p>
                  <div className="flex gap-3">
                    {AVATAR_OPTIONS.map((item) => {
                      const selected = item.id === avatarId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAvatarId(item.id);
                            handleSave(item.id);
                          }}
                          className={`overflow-hidden rounded-xl border-2 transition ${selected
                            ? "scale-105 border-white"
                            : "border-white/20 opacity-80 hover:opacity-100"
                            }`}
                        >
                          <img src={item.src} alt={item.label} className="h-10 w-10 object-cover" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Account Details</h3>
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
                      aria-label="Edit details"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-white/50">Name</p>
                    {editing ? (
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-white/50"
                      />
                    ) : (
                      <p className="mt-0.5 text-sm font-medium text-white">{name}</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-white/50">Username</p>
                    {editing ? (
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/20 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-white/50"
                      />
                    ) : (
                      <p className="mt-0.5 text-sm font-medium text-white">@{username}</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-white/50">Email</p>
                    <p className="mt-0.5 text-sm text-white/80">{user.email}</p>
                  </div>
                </div>

                {editing && (
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="flex-1 rounded-xl border border-white/20 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSave()}
                      className="flex-1 rounded-xl bg-white py-2 text-xs font-semibold text-black transition hover:bg-white/90 disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save"}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={async () => {
                  await supabase.auth.signOut();
                  await signOut();
                  await refetch();
                  setOpen(false);
                  router.refresh();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <LogOutIcon className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
