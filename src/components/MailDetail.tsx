import React, { useState } from "react";
import { Mail as MailType } from "../types";
import { 
  ArrowLeft, 
  Calendar, 
  Eye, 
  Code, 
  CheckCircle,
  Copy
} from "lucide-react";

interface MailDetailProps {
  mail: MailType | null;
  onBack: () => void;
}

export function MailDetail({ mail, onBack }: MailDetailProps) {
  const [viewMode, setViewMode] = useState<"formatted" | "plain">("formatted");
  const [copiedText, setCopiedText] = useState(false);

  if (!mail) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-rose-800/60 p-8 text-center animate-fade-in bg-rose-50/10">
        <div className="bg-pink-100 border-2 border-rose-950 p-5 rounded-full mb-4 shadow-[2px_3px_0_0_#4c0519] animate-bounce">
          <span className="text-4xl block">💌</span>
        </div>
        <h3 className="text-base font-extrabold text-rose-950 font-display">没有拆开的信纸</h3>
        <p className="text-xs text-rose-800/80 mt-1 max-w-xs leading-relaxed">
          在左边的信件篮子里挑一封有眼缘的邮件，点击后泡泡就可以为你瞬间拆开阅览哦！🍭
        </p>
      </div>
    );
  }

  // Helper to extract clean sender and email
  const parseSender = (senderStr: string) => {
    const emailRegex = /<([^>]+)>/;
    const match = senderStr.match(emailRegex);
    if (match) {
      const email = match[1];
      const name = senderStr.replace(emailRegex, "").trim();
      return { name: name || email, email };
    }
    return { name: senderStr, email: senderStr };
  };

  const sender = parseSender(mail.source || "未知投递员");
  const mailBody = mail.message || mail.body || "";
  const mailHtml = mail.html || "";
  const hasHtml = !!mailHtml;

  const handleCopyRaw = () => {
    const rawText = `From: ${mail.source}\nSubject: ${mail.subject}\nDate: ${mail.created_at}\n\n${mailBody}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(rawText);
    }
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const formattedDate = () => {
    try {
      const d = new Date(mail.created_at);
      if (isNaN(d.getTime())) {
        return typeof mail.created_at === "string" ? mail.created_at : "很久以前";
      }
      return d.toLocaleString("zh-CN", { 
        year: "numeric", 
        month: "2-digit", 
        day: "2-digit", 
        hour: "2-digit", 
        minute: "2-digit" 
      });
    } catch {
      return String(mail.created_at);
    }
  };

  // Cute styled iframe layout
  const iframeSrcDoc = hasHtml ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #4c0519;
            line-height: 1.6;
            margin: 20px;
            font-size: 14px;
            word-wrap: break-word;
            background-color: #fffdfd;
          }
          a {
            color: #ec4899;
            text-decoration: underline;
            font-weight: bold;
          }
          img {
            max-width: 100%;
            height: auto;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
          }
        </style>
      </head>
      <body>
        ${mailHtml}
      </body>
    </html>
  ` : "";

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden relative font-sans">
      
      {/* Playful Sweet letterhead bar */}
      <div className="p-4 border-b-4 border-rose-950 flex items-center justify-between bg-pink-50/80">
        <button 
          onClick={onBack}
          className="flex items-center text-xs font-bold text-rose-950 hover:bg-rose-100 border-2 border-rose-950 p-1.5 px-3 rounded-xl transition-all shadow-[1.5px_1.5px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none bg-white md:hidden cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1 text-pink-500" />
          返回收件篮
        </button>

        <div className="hidden md:block text-[10px] font-bold font-mono text-rose-600/50">
          STAMP ID: {mail.id}
        </div>

        <div className="flex items-center space-x-2">
          {hasHtml && (
            <div className="bg-pink-100/50 p-1 border-2 border-rose-950 rounded-xl flex">
              <button
                onClick={() => setViewMode("formatted")}
                className={`flex items-center px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === "formatted"
                    ? "bg-white text-rose-950 shadow-[1px_1.5px_0_0_#4c0519] border border-rose-950/20"
                    : "text-rose-800/70"
                }`}
              >
                <Eye className="w-3 h-3 mr-1 text-pink-500" />
                格式网页
              </button>
              <button
                onClick={() => setViewMode("plain")}
                className={`flex items-center px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === "plain"
                    ? "bg-white text-rose-950 shadow-[1px_1.5px_0_0_#4c0519] border border-rose-950/20"
                    : "text-rose-800/70"
                }`}
              >
                <Code className="w-3 h-3 mr-1 text-teal-500" />
                纯文本
              </button>
            </div>
          )}

          <button
            onClick={handleCopyRaw}
            title="复制邮件整篇原文"
            className="p-2 text-rose-950 hover:bg-rose-100 rounded-xl transition-colors border-2 border-rose-950 bg-white shadow-[1.5px_1.5px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
          >
            {copiedText ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Sweet Postcard Letter Sender Header */}
      <div className="px-6 py-5 border-b-4 border-rose-950 bg-[#FFFDFE] relative">
        <div className="absolute top-5 right-6 text-2xl select-none animate-pulse">
          💌
        </div>

        <h1 className="text-base sm:text-lg font-extrabold font-display text-rose-950 tracking-tight leading-snug mb-3">
          {mail.subject || "(无主题信件)"}
        </h1>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 text-xs">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-pink-100 border-2 border-rose-950 flex items-center justify-center text-rose-950 font-bold text-base shadow-[1px_1px_0_0_#4c0519]">
              🐱
            </div>
            <div>
              <div className="font-extrabold text-rose-950">
                {sender.name}
              </div>
              <div className="text-[10px] text-rose-600/60 font-mono tracking-tight font-medium">
                {sender.email}
              </div>
            </div>
          </div>

          <div className="flex items-center text-rose-950 text-[10px] font-bold bg-amber-50 border-2 border-rose-950 px-2.5 py-1 rounded-xl shadow-[1.5px_1.5px_0_0_#4c0519] font-mono leading-none">
            <Calendar className="w-3 h-3 mr-1 text-amber-500 shrink-0" />
            {formattedDate()}
          </div>
        </div>
      </div>

      {/* Sweet postcard internal message container */}
      <div className="flex-1 overflow-y-auto bg-rose-50/20 p-5 flex flex-col justify-between">
        
        {/* White stationery sheet */}
        <div className="bg-white rounded-2xl border-2 border-rose-950 shadow-[3px_4px_0_0_#4c0519] h-full min-h-[300px] flex flex-col overflow-hidden relative">
          
          {/* Notebook line rules background style */}
          <div className="absolute top-0 bottom-0 left-10 w-0.5 bg-rose-100 pointer-events-none" />

          {viewMode === "formatted" && hasHtml ? (
            <div className="flex-1 w-full h-full relative">
              <iframe
                title="Candy HTML Content"
                srcDoc={iframeSrcDoc}
                sandbox="allow-popups"
                className="w-full h-full border-0 absolute inset-0 pl-4 py-2"
              />
            </div>
          ) : (
            <div className="p-6 pl-14 overflow-auto font-sans text-rose-950 whitespace-pre-wrap break-words leading-relaxed select-text text-xs sm:text-sm font-medium tracking-tight">
              {mailBody || (
                <div className="text-rose-400 italic flex items-center justify-center py-12 space-x-2">
                  <span>🧸</span>
                  <span>这封糖果包裹里没有纯文本的纸片信</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Playful warning note */}
        <div className="mt-4 flex items-start text-[10px] text-rose-900 bg-amber-100/50 border-2 border-rose-950 p-2.5 rounded-xl">
          <span className="text-xs mr-1">🍬</span>
          <div className="font-semibold leading-relaxed">
            安全蜜罐防御就位：外部执行脚本和表单提包已被锁在泡泡里。请不要点击来源神秘的链接哦！
          </div>
        </div>
      </div>
    </div>
  );
}
