import React, { useState } from "react";
import { AddressRecord } from "../types";
import { 
  Trash2, 
  Plus, 
  Key, 
  Clock, 
  CheckCircle, 
  Copy
} from "lucide-react";

interface HistorySidebarProps {
  history: AddressRecord[];
  activeAddress: string | null;
  onSelectAddress: (address: string) => void;
  onDeleteAddress: (address: string) => void;
  onGenerateNew: (customName?: string, selectedDomain?: string) => Promise<void>;
  onImportJWT: (address: string, jwt: string) => void;
  domains: string[];
  isGenerating: boolean;
}

export function HistorySidebar({
  history,
  activeAddress,
  onSelectAddress,
  onDeleteAddress,
  onGenerateNew,
  onImportJWT,
  domains,
  isGenerating
}: HistorySidebarProps) {
  const [showImport, setShowImport] = useState(false);
  const [importAddress, setImportAddress] = useState("");
  const [importJwt, setImportJwt] = useState("");
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  // Custom address params
  const [useCustomPrefix, setUseCustomPrefix] = useState(false);
  const [customPrefix, setCustomPrefix] = useState("");
  const [selectedDomain, setSelectedDomain] = useState(domains[0] || "ommmo.eu.cc");

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importAddress || !importJwt) return;
    onImportJWT(importAddress.trim(), importJwt.trim());
    setImportAddress("");
    setImportJwt("");
    setShowImport(false);
  };

  const handleCopy = (address: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(address);
    }
    setCopiedAddress(address);
    setTimeout(() => setCopiedAddress(null), 1500);
  };

  const handleNewAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateNew(
      useCustomPrefix && customPrefix.trim() ? customPrefix.trim() : undefined,
      selectedDomain
    );
    setCustomPrefix("");
  };

  return (
    <div className="h-full flex flex-col bg-rose-50/20 border-r-4 border-rose-950 overflow-hidden w-full max-w-xs shrink-0 font-sans select-none">
      
      {/* Adorable Candy Box Cover Header */}
      <div className="p-4 border-b-4 border-rose-950 bg-gradient-to-r from-pink-100 to-rose-100 relative">
        <span className="absolute top-2.5 right-2 text-lg">🎀</span>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center space-x-1.5">
            <span className="text-xl">🍭</span>
            <h2 className="text-sm font-extrabold text-rose-950 font-display">
              糖果储藏盒
            </h2>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-950 text-white rounded-full">
            已存 {history.length} 颗
          </span>
        </div>
        <p className="text-[11px] text-rose-800/85 font-medium leading-relaxed">
          在这里，你可以揉捏并封存多个甜甜的临时邮箱哦！点击便能快速切换。
        </p>
      </div>

      {/* Control Pane - Cute Tab Sliders and Forms */}
      <div className="p-4 border-b-4 border-rose-950 bg-[#FFFDFF] space-y-3.5">
        
        {/* Adorable Rounded Bubble Tabs */}
        <div className="flex rounded-xl bg-pink-100/60 p-1 border-2 border-rose-950 text-xs">
          <button
            onClick={() => setShowImport(false)}
            className={`flex-1 py-1 px-1.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
              !showImport ? "bg-white text-rose-950 shadow-[1px_2px_0_0_#4c0519] border-2 border-rose-950" : "text-rose-800/70"
            }`}
          >
            🍬 随机捏制
          </button>
          <button
            onClick={() => setShowImport(true)}
            className={`flex-1 py-1 px-1.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
              showImport ? "bg-white text-rose-950 shadow-[1px_2px_0_0_#4c0519] border-2 border-rose-950" : "text-rose-800/70"
            }`}
          >
            🎪 秘钥复原
          </button>
        </div>

        {!showImport ? (
          <form onSubmit={handleNewAddressSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-rose-900 flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useCustomPrefix}
                  onChange={(e) => setUseCustomPrefix(e.target.checked)}
                  className="rounded-md border-2 border-rose-950 bg-white text-pink-600 focus:ring-0 mr-1.5 w-4 h-4 cursor-pointer"
                />
                添加草莓前缀
              </label>
            </div>

            {useCustomPrefix && (
              <div className="space-y-1 animate-fade-in">
                <input
                  type="text"
                  placeholder="如: test, sweet, candy"
                  value={customPrefix}
                  onChange={(e) => setCustomPrefix(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border-2 border-rose-950 bg-rose-50/30 text-rose-950 placeholder-rose-950/40 font-medium focus:outline-hidden"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-rose-950/70 block ml-1">配料域名选择</label>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full text-xs px-2 py-1.5 rounded-xl border-2 border-rose-950 bg-white text-rose-950 font-semibold focus:outline-hidden cursor-pointer"
              >
                {domains.map((dom) => (
                  <option key={dom} value={dom}>
                    {dom}
                  </option>
                ))}
                {domains.length === 0 && <option value="ommmo.eu.cc">ommmo.eu.cc</option>}
              </select>
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full flex items-center justify-center py-2 px-3 border-2 border-rose-950 rounded-xl shadow-[2px_3px_0_0_#4c0519] text-xs font-extrabold text-white bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-500 hover:to-rose-500 active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5 shrink-0" />
              {isGenerating ? "搅拌烘焙中..." : "新增一颗邮箱 🍭"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleImportSubmit} className="space-y-2.5">
            <input
              type="text"
              placeholder="要复原的邮箱地址 (例如 admin@...)"
              value={importAddress}
              onChange={(e) => setImportAddress(e.target.value)}
              required
              className="w-full text-xs px-3 py-2 rounded-xl border-2 border-rose-950 bg-rose-50/20 text-rose-950 font-medium placeholder-rose-950/30 focus:outline-hidden"
            />
            <input
              type="text"
              placeholder="导入凭证 / JWT Secret"
              value={importJwt}
              onChange={(e) => setImportJwt(e.target.value)}
              required
              className="w-full text-xs px-3 py-2 rounded-xl border-2 border-rose-950 bg-rose-50/20 text-rose-950 font-mono placeholder-rose-950/30 focus:outline-hidden"
            />
            <button
              type="submit"
              className="w-full flex items-center justify-center py-2 px-3 border-2 border-rose-950 rounded-xl shadow-[2px_3px_0_0_#4c0519] text-xs font-extrabold text-rose-950 bg-purple-100 hover:bg-purple-200 cursor-pointer active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all"
            >
              <Key className="w-4 h-4 mr-1.5 text-purple-600" />
              注入时光魔法 🔮
            </button>
          </form>
        )}
      </div>

      {/* Saved Accounts List with cute backgrounds */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <div className="text-[10px] font-bold text-rose-950/50 tracking-wider uppercase px-2 mb-1">
          🍬 储藏夹里的香气邮箱
        </div>

        {history.map((record) => {
          const isActive = record.address === activeAddress;
          return (
            <div
              key={record.address}
              onClick={() => onSelectAddress(record.address)}
              className={`group flex items-center justify-between p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                isActive
                  ? "bg-pink-100/50 border-rose-950 shadow-[2.5px_2.5px_0_0_#4c0519]"
                  : "bg-white hover:bg-rose-50/40 border-rose-950/10 hover:border-rose-950/60"
              }`}
            >
              <div className="min-w-0 flex-1 pr-1.5">
                <div className="flex items-center space-x-1.5">
                  <span className={`text-base shrink-0 ${isActive ? "animate-pulse" : ""}`}>
                    {isActive ? "⭐" : "🍬"}
                  </span>
                  <span
                    className={`text-xs font-bold truncate tracking-tight ${
                      isActive ? "text-rose-950" : "text-rose-900/80"
                    }`}
                    title={record.address}
                  >
                    {record.address}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5 mt-1 text-[9px] text-rose-600 font-bold ml-5">
                  <Clock className="w-3 h-3 text-pink-500" />
                  <span>{record.createdAt || "刚刚生成"}</span>
                </div>
              </div>

              {/* Action Buttons inside Card */}
              <div className="flex items-center space-x-1 shrink-0">
                <button
                  onClick={(e) => handleCopy(record.address, e)}
                  title="拷贝地址"
                  className="p-1 px-1.5 text-rose-900 hover:bg-amber-100 bg-white border border-rose-950/30 hover:border-rose-950 rounded-lg transition-all"
                >
                  {copiedAddress === record.address ? (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("真的要扔掉这一颗邮箱吗？扔掉后如果没有导出JWT，可就找不回了喔 🧸")) {
                      onDeleteAddress(record.address);
                    }
                  }}
                  title="丢进垃圾箱"
                  className="p-1 px-1.5 text-rose-400 hover:text-rose-900 hover:bg-rose-100 bg-white border border-rose-950/30 hover:border-rose-950 rounded-lg transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center p-8 text-center text-rose-800/60 bg-white/60 rounded-2xl border-2 border-dashed border-rose-950/30 mt-2">
            <span className="text-3xl block mb-2">🎁</span>
            <p className="text-xs font-bold">储藏盒里还没有糖果</p>
            <p className="text-[10px] text-rose-700/60 mt-1 max-w-[180px] leading-relaxed">
              点击上方“新增”或者捏制来拥有一颗精美的小信箱叭！
            </p>
          </div>
        )}
      </div>

      {/* Info bottom panel styled gracefully */}
      <div className="p-3.5 bg-pink-100/50 border-t-4 border-rose-950 text-[11px] text-rose-900/90 font-medium flex items-start space-x-1.5">
        <span className="text-xs leading-none">🎀</span>
        <div className="leading-relaxed">
          每个生成的临时邮箱都有它自己的 <span className="font-extrabold text-rose-950">JWT 时光密钥</span> 锁在浏览器里，刷新也不怕消失！
        </div>
      </div>
    </div>
  );
}
