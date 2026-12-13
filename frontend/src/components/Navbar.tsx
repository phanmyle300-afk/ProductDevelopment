"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Shield,
  ShieldAlert,
  Plus,
  Menu,
  Bell,
} from "lucide-react";
import { Button } from "./ui/Button";

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [blindMode, setBlindMode] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ts_blind_mode");
      if (saved === "false") {
        setBlindMode(false);
      }
    } catch {}

    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === "boolean") {
        setBlindMode(detail);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("ts-blind-mode-changed", handleSync);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("ts-blind-mode-changed", handleSync);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleBlindMode = () => {
    const next = !blindMode;
    setBlindMode(next);
    try {
      localStorage.setItem("ts_blind_mode", String(next));
    } catch {}
    window.dispatchEvent(new CustomEvent("ts-blind-mode-changed", { detail: next }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/candidates?q=${encodeURIComponent(q)}` : "/candidates");
  };

  return (
    <header className="h-14 bg-white/95 backdrop-blur-sm border-b border-[#E5E5E0] sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile Menu Toggle & Global Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-md">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="md:hidden p-2 rounded-lg text-[#6B6B66] hover:text-[#1A1A1A] hover:bg-[#F7F7F5] focus:outline-none shrink-0"
            aria-label="Mở menu quản trị"
          >
            <Menu size={18} />
          </button>
        )}

        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E9E98]"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm ứng viên, vị trí, mã (#TSC-XXXX)..."
            className="w-full h-8 sm:h-9 pl-9 pr-10 text-xs bg-[#F7F7F5] border border-[#E5E5E0] rounded-lg text-[#1A1A1A] placeholder-[#9E9E98] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0F766E] focus:bg-white transition-colors"
          />
          <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-[#9E9E98] bg-white border border-[#E5E5E0] rounded shadow-xs">
            ⌘K
          </kbd>
        </form>
      </div>

      {/* Right: Actions & Blind Screening */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Blind Screening Toggle */}
        <button
          type="button"
          onClick={toggleBlindMode}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
            blindMode
              ? "bg-[#F0FDFA] border-[#CCFBF1] text-[#0F766E]"
              : "bg-[#F7F7F5] border-[#E5E5E0] text-[#6B6B66] hover:bg-[#EFEFEA]"
          }`}
          title="Bật/Tắt chế độ ẩn tên, SĐT và email ứng viên để đánh giá công bằng"
        >
          {blindMode ? (
            <>
              <Shield size={13} className="text-[#0F766E]" />
              <span className="hidden sm:inline">Ẩn danh ứng viên: BẬT</span>
              <span className="sm:hidden">Ẩn danh BẬT</span>
            </>
          ) : (
            <>
              <ShieldAlert size={13} className="text-[#B45309]" />
              <span className="hidden sm:inline">Ẩn danh ứng viên: TẮT</span>
              <span className="sm:hidden">Ẩn danh TẮT</span>
            </>
          )}
        </button>

        {/* Notifications Shortcut */}
        <Link
          href="/notifications"
          className="p-2 rounded-lg border border-[#E5E5E0] text-[#6B6B66] hover:text-[#0F766E] hover:bg-[#F0FDFA] transition-colors"
          title="Xem thông báo"
          aria-label="Xem thông báo"
        >
          <Bell size={15} />
        </Link>

        {/* Primary Quick Action */}
        <div className="hidden sm:flex items-center gap-2">
          <Link href="/jobs?create=true">
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={13} />}
            >
              Đăng Tin Mới
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
