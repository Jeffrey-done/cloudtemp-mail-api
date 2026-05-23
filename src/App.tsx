import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Mail, AddressRecord } from "./types";
import { MailDetail } from "./components/MailDetail";
import { HistorySidebar } from "./components/HistorySidebar";
import { 
  Inbox, 
  RefreshCw, 
  Copy, 
  CheckCircle, 
  Mail as MailIcon, 
  QrCode, 
  Volume2, 
  VolumeX, 
  Search, 
  ArrowLeft,
  X,
  Layers,
  Sparkles,
  CheckCheck
} from "lucide-react";

export default function App() {
  const [history, setHistory] = useState<AddressRecord[]>(() => {
    const stored = localStorage.getItem("temp_emails_history");
    return stored ? JSON.parse(stored) : [];
  });

  const [activeRecord, setActiveRecord] = useState<AddressRecord | null>(() => {
    const stored = localStorage.getItem("temp_emails_active");
    return stored ? JSON.parse(stored) : null;
  });

  const [mails, setMails] = useState<Mail[]>([]);
  const [readMails, setReadMails] = useState<number[]>(() => {
    const stored = localStorage.getItem("temp_emails_read_ids");
    return stored ? JSON.parse(stored) : [];
  });

  const [domains, setDomains] = useState<string[]>(["ommmo.eu.cc"]);
  const [selectedMail, setSelectedMail] = useState<Mail | null>(null);
  
  // App UI State
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(true);
  
  // Custom domains config & QR display
  const [showQrModal, setShowQrModal] = useState(false);
  const [showHistoryModalMobile, setShowHistoryModalMobile] = useState(false);

  // Auto-refresh countdown (e.g., 10 seconds)
  const [countdown, setCountdown] = useState(10);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Responsive mobile view state
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  // Track the previous mail count to play chime when new mail arrives
  const prevMailCountRef = useRef<number>(0);

  // Sound effects utilizing cute candy bubble pops & synth-pop melodies
  const playNewMailChime = () => {
    if (!audioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      // Cute bubble pop sequence (chime)
      const playPop = (freq: number, delay: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0, ctx.currentTime + delay);
        gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
        
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + dur);
      };

      // Sweety rapid arpeggio
      playPop(523.25, 0, 0.15);     // C5
      playPop(659.25, 0.06, 0.15);   // E5
      playPop(783.99, 0.12, 0.15);   // G5
      playPop(987.77, 0.18, 0.25);   // B5
    } catch (e) {
      console.warn("Chime playback failed", e);
    }
  };

  // Sound for generating address (Pop sound)
  const playGenerateSound = () => {
    if (!audioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {}
  };

  // Copied address tooltip state
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Fetch domain list on mount
  useEffect(() => {
    const fetchDomains = async () => {
      try {
        const res = await fetch("/api/domain", {
          headers: activeRecord?.jwt ? { "Authorization": `Bearer ${activeRecord.jwt}` } : {}
        });
        if (res.ok) {
          const doms = await res.json();
          if (Array.isArray(doms) && doms.length > 0) {
            setDomains(doms);
          }
        }
      } catch (err) {
        console.warn("CORS/Fetch error loading domains directly - using default domains list", err);
      }
    };
    fetchDomains();
  }, [activeRecord?.jwt]);

  // Synchronize history & active address to localStorage
  useEffect(() => {
    localStorage.setItem("temp_emails_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (activeRecord) {
      localStorage.setItem("temp_emails_active", JSON.stringify(activeRecord));
    } else {
      localStorage.removeItem("temp_emails_active");
    }
  }, [activeRecord]);

  // Handle address generation
  const onGenerateNew = useCallback(async (customName?: string, selectedDomain?: string) => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const body: { name?: string; domain?: string } = {};
      if (customName) body.name = customName;
      if (selectedDomain) body.domain = selectedDomain;

      const res = await fetch("/api/new_address", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errObj = await res.json();
        throw new Error(errObj.error || "生成糖果信箱失败 🍭");
      }

      const data = await res.json(); // returns { jwt, address, address_id }
      
      const newRecord: AddressRecord = {
        address: data.address,
        jwt: data.jwt,
        address_id: data.address_id,
        createdAt: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
      };

      setActiveRecord(newRecord);
      setHistory((prev) => [newRecord, ...prev.filter((r) => r.address !== newRecord.address)]);
      setSelectedMail(null);
      setMails([]);
      prevMailCountRef.current = 0;
      playGenerateSound();
      
      setInfoMsg(`甜甜的临时邮箱生成好啦: ${data.address} 🍬`);
      setTimeout(() => setInfoMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "请求服务器时发生未知错误，可能是糖果掉到地上了 🧸");
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // If no active address on mount, automatically create a standard random one!
  useEffect(() => {
    if (!activeRecord) {
      onGenerateNew();
    }
  }, [onGenerateNew]);

  // Handler for fetching mails
  const fetchMails = async (silent = false) => {
    if (!activeRecord) return;
    if (!silent) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/mails?limit=25&offset=0`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${activeRecord.jwt}`,
        },
      });

      if (!res.ok) {
        throw new Error("同步新邮件失败啦 🥞");
      }

      const rawMails = await res.json();
      if (Array.isArray(rawMails)) {
        // Adjust elements
        const sortedMails = [...rawMails].sort((a, b) => {
          const tA = new Date(a.created_at).getTime();
          const tB = new Date(b.created_at).getTime();
          return tB - tA;
        });

        setMails(sortedMails);

        // Check for new incoming emails
        if (sortedMails.length > prevMailCountRef.current) {
          if (prevMailCountRef.current > 0) {
            playNewMailChime();
          }
          prevMailCountRef.current = sortedMails.length;
        } else if (sortedMails.length < prevMailCountRef.current) {
          prevMailCountRef.current = sortedMails.length;
        }
      }
    } catch (err: any) {
      console.error(err);
      if (!silent) {
        setErrorMsg("服务器开小差咯，将会在几秒后重新投递邮箱。");
        setTimeout(() => setErrorMsg(null), 6000);
      }
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // Poll for mail receipts based on countdown matching
  useEffect(() => {
    if (!activeRecord) return;
    
    // Explicit initial load
    fetchMails();

    // Reset countdown
    setCountdown(10);

    // Cleans up previous intervals
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchMails(true); // Silent fetch
          return 10;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [activeRecord?.address]);

  // Account selector handlers
  const onSelectAddress = (addressStr: string) => {
    const record = history.find((r) => r.address === addressStr);
    if (record) {
      setActiveRecord(record);
      setSelectedMail(null);
      setMails([]);
      prevMailCountRef.current = 0;
      // Close mobile history modal
      setShowHistoryModalMobile(false);
    }
  };

  const onDeleteAddress = (addressStr: string) => {
    const newHistory = history.filter((r) => r.address !== addressStr);
    setHistory(newHistory);
    if (activeRecord?.address === addressStr) {
      if (newHistory.length > 0) {
        setActiveRecord(newHistory[0]);
      } else {
        setActiveRecord(null);
        // Automatically trigger a random account generation if the last account gets cleared out
        setTimeout(() => {
          onGenerateNew();
        }, 300);
      }
      setSelectedMail(null);
      setMails([]);
      prevMailCountRef.current = 0;
    }
  };

  const onImportJWT = (address: string, jwt: string) => {
    const record: AddressRecord = {
      address,
      jwt,
      address_id: Math.floor(Math.random() * 100000), // generic mock address id if imports doesn't supply one
      createdAt: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
    };
    setActiveRecord(record);
    setHistory((prev) => [record, ...prev.filter((r) => r.address !== address)]);
    setSelectedMail(null);
    setMails([]);
    prevMailCountRef.current = 0;
    playGenerateSound();
  };

  const markMailAsRead = (mailId: number) => {
    if (!readMails.includes(mailId)) {
      const updated = [...readMails, mailId];
      setReadMails(updated);
      localStorage.setItem("temp_emails_read_ids", JSON.stringify(updated));
    }
  };

  const markAllAsRead = () => {
    const mailIds = mails.map(m => m.id);
    const uniqueMerged = Array.from(new Set([...readMails, ...mailIds]));
    setReadMails(uniqueMerged);
    localStorage.setItem("temp_emails_read_ids", JSON.stringify(uniqueMerged));
    setInfoMsg("全部标为已读啦 ⭐");
    setTimeout(() => setInfoMsg(null), 2500);
  };

  const handleCopyAddress = () => {
    if (!activeRecord) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(activeRecord.address);
    }
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  // Memoized filter for mails using the free-text search input
  const filteredMails = useMemo(() => {
    if (!searchQuery) return mails;
    const query = searchQuery.toLowerCase().trim();
    return mails.filter((m) => {
      const senderVal = (m.source || "").toLowerCase();
      const subjectVal = (m.subject || "").toLowerCase();
      const bodyVal = (m.message || m.body || "").toLowerCase();
      return (
        senderVal.includes(query) ||
        subjectVal.includes(query) ||
        bodyVal.includes(query)
      );
    });
  }, [mails, searchQuery]);

  // Display date formatter inside lists
  const listDate = (dateStr: string | number) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "刚刚";
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMin = Math.floor(diffMs / 60000);

      if (diffMin < 1) return "刚刚 🎈";
      if (diffMin < 60) return `${diffMin}分钟前 ⏱️`;
      
      const diffHrs = Math.floor(diffMin / 60);
      if (diffHrs < 24) return `${diffHrs}小时前`;

      return d.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
    } catch {
      return "刚刚 🎀";
    }
  };

  return (
    <div className="min-h-screen bg-rose-50/40 text-rose-950 flex flex-col font-sans select-none antialiased relative overflow-x-hidden">
      
      {/* Playful Floating candy blobs background */}
      <div className="absolute top-10 left-[-100px] w-96 h-96 rounded-full bg-pink-200/40 blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-[-100px] w-96 h-96 rounded-full bg-amber-200/30 blur-3xl pointer-events-none" />
      <div className="absolute top-[40%] right-[20%] w-80 h-80 rounded-full bg-purple-200/30 blur-3xl pointer-events-none" />

      {/* Sweet loading bar at very top styled as a rainbow stripe */}
      {activeRecord && (
        <div className="w-full h-1.5 bg-pink-100 relative overflow-hidden shrink-0">
          <div 
            className="h-full bg-gradient-to-r from-pink-400 via-amber-300 to-emerald-300 transition-all duration-1000 ease-linear"
            style={{ width: `${(countdown / 10) * 100}%` }}
          />
        </div>
      )}

      {/* Top Cute Candy Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b-4 border-rose-950 px-6 py-4 flex items-center justify-between shadow-[0_4px_0_0_#4c0519]">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-400 to-rose-400 shadow-[2px_3px_0_0_#4c0519] border-2 border-rose-950 flex items-center justify-center text-white text-2xl select-none animate-bounce">
            🍬
          </div>
          <div>
            <h1 className="text-lg font-bold text-rose-950 tracking-tight font-display flex items-center">
              糖果临时邮 ∙ Candy Mail
              <span className="ml-2 text-[10px] font-bold text-pink-700 bg-pink-50 border-2 border-pink-200 px-2 py-0.5 rounded-full font-mono animate-pulse">
                SWEET V1.0
              </span>
            </h1>
            <p className="text-xs text-rose-800/80 font-medium">
              无拘无束的糖果风邮箱，吃颗糖，收封信 ✨ 
            </p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center space-x-2.5">
          {/* Chime sound controller */}
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            title={audioEnabled ? "静音通知音效 🔇" : "开启通知音效 🔊"}
            className={`p-2 rounded-xl border-2 border-rose-950 shadow-[2px_2px_0_0_#4c0519] transition-all cursor-pointer active:translate-y-0.5 active:translate-x-0.5 active:shadow-none ${
              audioEnabled 
                ? "bg-amber-100 text-amber-900 hover:bg-amber-200" 
                : "bg-rose-100 text-rose-500 hover:bg-rose-200"
            }`}
          >
            {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Quick Stats Countdown Balloon */}
          <div className="hidden sm:flex items-center space-x-1.5 text-xs text-rose-900 font-medium bg-pink-100/80 border-2 border-rose-950 px-3 py-1.5 rounded-xl shadow-[2px_2px_0_0_#4c0519]">
            <span className="animate-pulse">🎈</span>
            <span>泡泡倒计时:</span>
            <span className="text-pink-600 font-bold font-mono">{countdown}秒</span>
          </div>

          {/* Mobile history sidebar toggle */}
          <button
            onClick={() => setShowHistoryModalMobile(true)}
            className="md:hidden flex items-center space-x-1 px-3 py-2 bg-purple-100 hover:bg-purple-200/95 border-2 border-rose-950 text-rose-950 rounded-xl text-xs font-semibold cursor-pointer shadow-[2px_2px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
          >
            <Layers className="w-3.5 h-3.5 text-purple-600" />
            <span>糖果盒 ({history.length})</span>
          </button>
        </div>
      </header>

      {/* Alert panels wrapper */}
      <div className="px-6 py-2.5 space-y-2 select-none">
        {errorMsg && (
          <div className="bg-rose-100 border-2 border-rose-950 text-rose-950 p-3 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-fade-in shadow-[2px_2px_0_0_#4c0519]">
            <span className="bg-rose-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs border border-rose-950">🧸</span>
            <p>{errorMsg}</p>
          </div>
        )}

        {infoMsg && (
          <div className="bg-emerald-100 border-2 border-rose-950 text-emerald-950 p-3 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-fade-in shadow-[2px_2px_0_0_#4c0519]">
            <span className="bg-emerald-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs border border-rose-950">🍭</span>
            <p>{infoMsg}</p>
          </div>
        )}
      </div>

      {/* Main Mailbox Workspace Layout */}
      <div className="flex-1 flex overflow-hidden relative max-w-[1600px] w-full mx-auto px-4 pb-6 gap-4">
        
        {/* Sidebar Component for Desktop/Tablet */}
        <div className="hidden md:block">
          <HistorySidebar
            history={history}
            activeAddress={activeRecord?.address || null}
            onSelectAddress={onSelectAddress}
            onDeleteAddress={onDeleteAddress}
            onGenerateNew={onGenerateNew}
            onImportJWT={onImportJWT}
            domains={domains}
            isGenerating={isGenerating}
          />
        </div>

        {/* Dynamic Mobile accounts slide-over modal */}
        {showHistoryModalMobile && (
          <div className="fixed inset-0 z-50 flex md:hidden animate-fade-in">
            {/* Backdrop */}
            <div 
              onClick={() => setShowHistoryModalMobile(false)}
              className="absolute inset-0 bg-rose-950/40 backdrop-blur-md transition-opacity"
            />
            {/* Sidebar container */}
            <div className="relative w-full max-w-xs h-full bg-white flex flex-col shadow-2xl border-r-4 border-rose-950 animate-fade-in">
              <div className="absolute right-4 top-4.5 z-10">
                <button 
                  onClick={() => setShowHistoryModalMobile(false)}
                  className="p-1.5 rounded-xl border-2 border-rose-950 bg-rose-100 text-rose-950 hover:bg-rose-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden h-full">
                <HistorySidebar
                  history={history}
                  activeAddress={activeRecord?.address || null}
                  onSelectAddress={onSelectAddress}
                  onDeleteAddress={onDeleteAddress}
                  onGenerateNew={onGenerateNew}
                  onImportJWT={onImportJWT}
                  domains={domains}
                  isGenerating={isGenerating}
                />
              </div>
            </div>
          </div>
        )}

        {/* Core Main App Interface Section */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden rounded-3xl border-4 border-rose-950 shadow-[6px_6px_0_0_#4c0519] bg-white">
          
          {/* Inbox Mail List Pane */}
          <div className={`w-full md:w-[350px] lg:w-[380px] flex flex-col border-r-4 border-rose-950 bg-white shrink-0 overflow-hidden ${
            mobileView === "detail" && selectedMail ? "hidden md:flex" : "flex"
          }`}>
            
            {/* Adorable Address Billboard Card */}
            <div className="p-5 border-b-4 border-rose-950 bg-gradient-to-b from-pink-50 via-rose-50/30 to-white relative">
              
              <div className="absolute top-2 right-2 text-xl select-none animate-pulse">
                🍰
              </div>

              <div className="text-[10px] font-bold text-pink-700 tracking-wider uppercase mb-1 flex items-center">
                <span className="mr-1">🍭</span> 我的香甜糖果邮箱地址
              </div>

              {activeRecord ? (
                <div className="space-y-3">
                  {/* Styled bubbly address widget */}
                  <div className="flex items-center bg-pink-100/50 hover:bg-pink-100 p-2.5 pl-3.5 rounded-2xl border-2 border-rose-950 transition-colors shadow-[2px_2px_0_0_#4c0519]">
                    <span 
                      className="text-xs sm:text-xs font-bold text-rose-950 truncate font-mono select-all flex-1 tracking-tight"
                      title={activeRecord.address}
                    >
                      {activeRecord.address}
                    </span>
                    <button
                      onClick={handleCopyAddress}
                      className="p-1.5 text-rose-950 hover:bg-rose-100 rounded-xl transition-all bg-white border-2 border-rose-950 shadow-[1.5px_1.5px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none shrink-0 ml-2 cursor-pointer"
                      title="拷贝糖果地址"
                    >
                      {copiedAddress ? (
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Playful actions under address billboard */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => fetchMails()}
                      disabled={isRefreshing}
                      className="flex-1 flex items-center justify-center py-2 px-3 border-2 border-rose-950 text-rose-950 bg-yellow-100 hover:bg-yellow-200 text-xs font-bold rounded-xl shadow-[2px_2px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 mr-1.5 text-amber-700 ${isRefreshing ? "animate-spin" : ""}`} />
                      {isRefreshing ? "正在捕捉信件..." : "摇一摇收信"}
                    </button>

                    <button
                      onClick={() => setShowQrModal(true)}
                      className="p-2 border-2 border-rose-950 hover:bg-rose-50 text-rose-950 rounded-xl bg-white shadow-[2px_2px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all cursor-pointer shrink-0"
                      title="生成二维码"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center justify-center text-center">
                  <div className="w-7 h-7 rounded-full border-3 border-pink-300 border-t-pink-600 animate-spin mb-2" />
                  <p className="text-xs text-rose-800">正在打包一颗新鲜出炉的糖果地址...</p>
                </div>
              )}
            </div>

            {/* Inboxes Navigation Filters and playful search */}
            <div className="p-4 border-b-2 border-rose-950 flex items-center justify-between bg-white space-x-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-pink-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="搜索发件人、糖果关键字..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-8 py-2 border-2 border-rose-950 rounded-xl focus:outline-hidden bg-rose-50/25 placeholder-rose-950/40 text-rose-950 font-medium"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2 text-rose-500 hover:text-rose-950"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {mails.length > 0 && (
                <button
                  onClick={markAllAsRead}
                  title="全部标为已读 🥞"
                  className="p-2 border-2 border-rose-950 hover:bg-pink-50 text-rose-950 rounded-xl bg-white shadow-[2px_2px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer shrink-0"
                >
                  <CheckCheck className="w-4 h-4 text-emerald-600" />
                </button>
              )}
            </div>

            {/* Email Cards List */}
            <div className="flex-1 overflow-y-auto bg-[#FFFDFE]">
              {filteredMails.map((mailItem) => {
                const isSelected = selectedMail?.id === mailItem.id;
                const isRead = readMails.includes(mailItem.id);
                return (
                  <div
                    key={mailItem.id}
                    onClick={() => {
                      setSelectedMail(mailItem);
                      markMailAsRead(mailItem.id);
                      setMobileView("detail");
                    }}
                    className={`p-4 border-b border-rose-100 hover:bg-rose-50/50 transition-all cursor-pointer relative select-none ${
                      isSelected
                        ? "bg-rose-100/40 border-l-4 border-l-pink-500"
                        : "border-l-4 border-l-transparent"
                    }`}
                  >
                    {!isRead && (
                      <span className="w-3 h-3 rounded-full bg-pink-500 absolute left-1.5 top-5 border border-white pulse-glow" />
                    )}

                    <div className="flex items-start justify-between mb-1 ml-1.5">
                      <span className={`text-xs truncate max-w-[170px] ${!isRead ? "font-bold text-rose-950" : "text-rose-800/70"}`}>
                        {mailItem.source?.replace(/<[^>]+>/, "").trim() || mailItem.source || "神秘星人 🪐"}
                      </span>
                      <span className="text-[10px] text-rose-600 font-semibold shrink-0 ml-2">
                        {listDate(mailItem.created_at)}
                      </span>
                    </div>

                    <div className={`text-xs mb-1 truncate ml-1.5 ${!isRead ? "font-bold text-rose-950" : "text-rose-900"}`}>
                      💌 {mailItem.subject || "(无主题糖果信)"}
                    </div>

                    <p className="text-[11px] text-rose-800/60 line-clamp-2 leading-relaxed ml-1.5">
                      {mailItem.message || mailItem.body || "（空空如也，或许没有写信纸）"}
                    </p>
                  </div>
                );
              })}

              {/* Candy waiting Empty state */}
              {mails.length === 0 && (
                <div className="flex flex-col items-center justify-center p-10 text-center h-full min-h-[350px]">
                  <div className="relative mb-5">
                    <div className="absolute -inset-3 bg-pink-200/50 rounded-full animate-ping opacity-60" />
                    <div className="bg-pink-100 border-2 border-rose-950 p-4 rounded-full relative shadow-[2px_3px_0_0_#4c0519]">
                      <span className="text-4xl block animate-bounce">🎈</span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-rose-950 font-display">正在搬板凳等信来... 🧸</h3>
                  <p className="text-xs text-rose-800/80 max-w-[220px] mt-2 leading-relaxed">
                    把上面的糖果邮箱贴到其他网站，小邮箱就会开始收集验证码或注册消息哦！
                  </p>

                  <div className="mt-5 flex items-center space-x-1.5 bg-emerald-50 border-2 border-emerald-900/30 px-3 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] text-emerald-800 font-bold tracking-wider uppercase">糖果雷达巡逻中</span>
                  </div>
                </div>
              )}

              {/* No match indicator */}
              {mails.length > 0 && filteredMails.length === 0 && (
                <div className="p-8 text-center text-rose-500">
                  <span className="text-3xl block mb-2">🕵️</span>
                  <p className="text-xs">没有找到味道符合的邮件</p>
                </div>
              )}
            </div>
          </div>

          {/* Central message visualizer - Postcard themed */}
          <div className={`flex-1 h-full min-w-0 ${
            mobileView === "list" ? "hidden md:block" : "block"
          }`}>
            <MailDetail
              mail={selectedMail}
              onBack={() => setMobileView("list")}
            />
          </div>
        </div>

      </div>

      {/* Sweet candy inspired QR Sharing Modal */}
      {showQrModal && activeRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 min-h-screen">
          <div 
            onClick={() => setShowQrModal(false)}
            className="absolute inset-0 bg-rose-950/40 backdrop-blur-md transition-opacity"
          />
          <div className="bg-white rounded-3xl border-4 border-rose-950 shadow-[6px_6px_0_0_#4c0519] max-w-sm w-full p-6 text-center z-10 animate-fade-in relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute right-4 top-4 p-1 rounded-xl border-2 border-rose-950 text-rose-950 hover:bg-rose-100 bg-rose-50"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-rose-950 font-display mb-2 flex items-center justify-center">
              🍬 糖果邮箱分享码
            </h3>
            <p className="text-xs text-rose-800/80 mb-5">
              扫一扫以下二维码，或者导出凭证
            </p>

            <div className="inline-block p-4 bg-pink-50 border-2 border-rose-950 rounded-2xl mb-4 shadow-[2px_2px_0_0_#4c0519]">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                  activeRecord.address
                )}`}
                alt="Email QR Code"
                referrerPolicy="no-referrer"
                className="w-40 h-40 select-none pointer-events-none rounded-xl"
              />
            </div>

            <div className="text-xs font-mono break-all font-bold bg-pink-50 text-rose-950 p-3 rounded-xl border-2 border-rose-950/40 mb-3 select-all">
              {activeRecord.address}
            </div>

            <button
              onClick={() => {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(JSON.stringify({ address: activeRecord.address, jwt: activeRecord.jwt }));
                }
                setInfoMsg("糖果凭证 JSON 数据已经悄悄复制好啦! ✨");
                setTimeout(() => setInfoMsg(null), 3000);
                setShowQrModal(false);
              }}
              className="mt-2 w-full text-xs font-bold py-2.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white border-2 border-rose-950 rounded-xl shadow-[2px_2px_0_0_#4c0519] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer transition-all flex items-center justify-center space-x-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>拷贝完整会话 Key JSON</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
