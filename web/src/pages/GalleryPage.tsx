import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Code2,
  GitFork,
  Heart,
  Link2,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  fetchGallery,
  fetchGalleryItem,
  formatViDate,
  likeGalleryItem,
  remixGalleryItem,
  type GalleryCategory,
  type GalleryItem,
} from "../api/cloudApi";
import { EXAMPLES } from "../examples/examplesData";

const LIKED_STORAGE_KEY = "bamboo_gallery_liked_ids";

function loadLikedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

const CATEGORY_LABELS: Record<GalleryCategory, string> = {
  but_ve: "Bút Vẽ",
  tro_choi: "Trò Chơi",
  am_thanh: "Âm Thanh",
  bieu_do: "Biểu Đồ",
  khac: "Khác",
};

const CATEGORY_BADGES: Record<GalleryCategory, string> = {
  but_ve: "bg-emerald-100 text-emerald-800",
  tro_choi: "bg-amber-100 text-amber-800",
  am_thanh: "bg-violet-100 text-violet-800",
  bieu_do: "bg-sky-100 text-sky-800",
  khac: "bg-slate-100 text-slate-700",
};

// 4 tác phẩm mẫu nổi bật từ kho ví dụ để trang luôn sinh động khi D1 chưa có bài đăng
const FEATURED_FALLBACK_ITEMS: (GalleryItem & { isFeaturedFallback: true })[] = [
  {
    id: "mau-but-ve",
    title: "Hoa văn Bút Vẽ rực rỡ",
    author_name: "Bamboo Team",
    category: "but_ve",
    description:
      "Vẽ hoa văn xoắn ốc nhiều màu bằng vòng lặp và thư viện bút_vẽ.",
    code:
      EXAMPLES.find((e) => e.code.includes("bút_vẽ"))?.code ??
      'sử_dụng bút_vẽ\nbút_vẽ.màu("xanh lá")\nlặp 36 lần:\n    lặp 4 lần:\n        bút_vẽ.đi(90)\n        bút_vẽ.phải(90)\n    bút_vẽ.phải(10)\n',
    thumbnail_data: "",
    likes: 24,
    remixes: 8,
    created_at: 1765000000,
    isFeaturedFallback: true,
  },
  {
    id: "mau-tro-choi",
    title: "Mini-game Hứng Sao",
    author_name: "Bamboo Team",
    category: "tro_choi",
    description:
      "Điều khiển phi thuyền hứng sao rơi và nghe hiệu ứng ăn điểm bằng trò_chơi + âm_thanh.",
    code:
      EXAMPLES.find((e) => e.id.includes("game_hung_sao"))?.code ??
      'sử_dụng trò_chơi\ntrò_chơi.tạo_màn_hình(480, 360, "#0f172a")\n',
    thumbnail_data: "",
    likes: 31,
    remixes: 12,
    created_at: 1764900000,
    isFeaturedFallback: true,
  },
  {
    id: "mau-am-thanh",
    title: "Giai điệu vui với âm_thanh",
    author_name: "Bamboo Team",
    category: "am_thanh",
    description:
      "Phát giai điệu piano từ danh sách nốt nhạc bằng Web Audio API tích hợp.",
    code:
      EXAMPLES.find((e) => e.code.includes("âm_thanh"))?.code ??
      'sử_dụng âm_thanh\nâm_thanh.nhạc_cụ("piano")\nmỗi nốt trong ["C4", "E4", "G4", "C5"]:\n    âm_thanh.phát_nốt(nốt, 0.35)\n',
    thumbnail_data: "",
    likes: 19,
    remixes: 5,
    created_at: 1764800000,
    isFeaturedFallback: true,
  },
  {
    id: "mau-bieu-do",
    title: "Biểu đồ trực quan dữ liệu",
    author_name: "Bamboo Team",
    category: "bieu_do",
    description:
      "Minh họa vẽ biểu đồ cột/đường/hàm số sắc nét ngay trên trình duyệt.",
    code:
      EXAMPLES.find((e) => e.code.includes("biểu_đồ"))?.code ??
      'sử_dụng biểu_đồ\nbiểu_đồ.vẽ_cột(["T2", "T3", "T4", "T5"], [4, 7, 5, 9], tiêu_đề="Số trang đọc")\n',
    thumbnail_data: "",
    likes: 15,
    remixes: 4,
    created_at: 1764700000,
    isFeaturedFallback: true,
  },
];

interface GalleryPageProps {
  initialItemId?: string | null;
  onItemChange?: (id: string | null) => void;
  onRemixInPlayground: (code: string) => void;
}

export function GalleryPage({
  initialItemId = null,
  onItemChange,
  onRemixInPlayground,
}: GalleryPageProps) {
  const [category, setCategory] = useState<string>("all");
  const [sort, setSort] = useState<"newest" | "popular">("newest");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiUnavailable, setApiUnavailable] = useState<boolean>(false);

  const [selectedItem, setSelectedItem] = useState<
    (GalleryItem & { isFeaturedFallback?: boolean }) | null
  >(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>(loadLikedIds);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [remixing, setRemixing] = useState<boolean>(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setApiUnavailable(false);
    try {
      const res = await fetchGallery({
        category,
        q: debouncedQuery,
        sort,
        page,
      });
      setItems(res.items);
      setHasMore(res.has_more);
      setTotal(res.total);
    } catch {
      setApiUnavailable(true);
      setItems([]);
      setHasMore(false);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [category, debouncedQuery, sort, page]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!initialItemId) {
      setSelectedItem(null);
      setDetailError(null);
      return;
    }

    const fallback = FEATURED_FALLBACK_ITEMS.find(
      (f) => f.id === initialItemId,
    );
    if (fallback) {
      setSelectedItem(fallback);
      setDetailError(null);
      return;
    }

    let cancelled = false;
    setDetailError(null);
    fetchGalleryItem(initialItemId)
      .then((item) => {
        if (!cancelled) {
          setSelectedItem(item);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(
            err instanceof Error
              ? err.message
              : "Không tìm thấy tác phẩm này trong Cộng đồng.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialItemId]);

  useEffect(() => {
    if (selectedItem) {
      document.title = `${selectedItem.title} — Thư viện Cộng đồng Bamboo Script`;
    } else {
      document.title = "Thư viện Cộng đồng — Bamboo Script";
    }
  }, [selectedItem]);

  const displayedItems = useMemo(() => {
    if (items.length > 0) {
      return items as (GalleryItem & { isFeaturedFallback?: boolean })[];
    }
    if (!loading && page === 1 && !debouncedQuery) {
      if (category === "all") return FEATURED_FALLBACK_ITEMS;
      return FEATURED_FALLBACK_ITEMS.filter((f) => f.category === category);
    }
    return [];
  }, [items, loading, page, debouncedQuery, category]);

  const showingFallback =
    items.length === 0 && !loading && displayedItems.length > 0;

  const handleOpenDetail = (
    item: GalleryItem & { isFeaturedFallback?: boolean },
  ) => {
    setSelectedItem(item);
    setDetailError(null);
    onItemChange?.(item.id);
  };

  const handleCloseDetail = () => {
    setSelectedItem(null);
    setDetailError(null);
    onItemChange?.(null);
  };

  const handleLike = async (
    item: GalleryItem & { isFeaturedFallback?: boolean },
  ) => {
    if (likingId === item.id) return;
    setLikeError(null);
    const alreadyLiked = likedIds.includes(item.id);
    const action: "like" | "unlike" = alreadyLiked ? "unlike" : "like";

    setLikingId(item.id);
    try {
      const res = await likeGalleryItem(item.id, action);
      const nextLiked =
        action === "like"
          ? [...likedIds, item.id]
          : likedIds.filter((id) => id !== item.id);
      setLikedIds(nextLiked);
      try {
        window.localStorage.setItem(
          LIKED_STORAGE_KEY,
          JSON.stringify(nextLiked),
        );
      } catch {
        // Bỏ qua
      }
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, likes: res.likes } : it)),
      );
      if (selectedItem?.id === item.id) {
        setSelectedItem({ ...selectedItem, likes: res.likes });
      }
    } catch (err) {
      setLikeError(
        err instanceof Error
          ? err.message
          : "Không thể cập nhật lượt thích lên máy chủ. Vui lòng thử lại.",
      );
    } finally {
      setLikingId(null);
    }
  };

  const handleRemix = async (
    item: GalleryItem & { isFeaturedFallback?: boolean },
  ) => {
    if (item.isFeaturedFallback) {
      onRemixInPlayground(item.code);
      return;
    }
    setRemixing(true);
    try {
      const res = await remixGalleryItem(item.id);
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, remixes: res.remixes } : it,
        ),
      );
      onRemixInPlayground(res.code);
    } catch {
      onRemixInPlayground(item.code);
    } finally {
      setRemixing(false);
    }
  };

  const handleCopyItemLink = async (id: string) => {
    const url = `${window.location.origin}/cong-dong/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Bỏ qua
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-emerald-50/30 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header giới thiệu */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                <Users className="h-3.5 w-3.5" />
                Thư viện Cộng đồng Bamboo Script
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Khám phá &amp; Remix Tác phẩm Học sinh
              </h1>
              <p className="text-sm text-slate-600">
                Xem tranh bút_vẽ, mini-game trò_chơi, giai điệu âm_thanh và biểu đồ
                từ cộng đồng. Bấm <strong>Remix</strong> để mở và tùy biến ngay
                trong Playground!
              </p>
            </div>
            <div className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-center sm:text-right">
              <div className="text-xs font-semibold text-emerald-800">
                Tổng tác phẩm
              </div>
              <div className="mt-0.5 text-2xl font-extrabold text-emerald-900">
                {total > 0 ? total : displayedItems.length}
              </div>
            </div>
          </div>
        </div>

        {/* Thanh lọc, tìm kiếm và sắp xếp */}
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "Tất cả" },
              { id: "but_ve", label: "Bút Vẽ" },
              { id: "tro_choi", label: "Trò Chơi" },
              { id: "am_thanh", label: "Âm Thanh" },
              { id: "bieu_do", label: "Biểu Đồ" },
              { id: "khac", label: "Khác" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  category === cat.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo tên tác phẩm hoặc tác giả..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as "newest" | "popular");
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none cursor-pointer"
            >
              <option value="newest">Mới nhất</option>
              <option value="popular">Yêu thích nhất</option>
            </select>
          </div>
        </div>

        {detailError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
            {detailError}
          </div>
        )}

        {likeError && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
            <span>{likeError}</span>
            <button
              type="button"
              onClick={() => setLikeError(null)}
              className="rounded p-1 hover:bg-rose-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showingFallback && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs text-emerald-900">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              {apiUnavailable
                ? "Đang hiển thị các tác phẩm mẫu nổi bật (chế độ ngoại tuyến). Hãy chạy dự án với Cloudflare D1 để xem bài đăng cộng đồng."
                : "Chưa có bài đăng nào trên Cộng đồng — dưới đây là 4 tác phẩm mẫu nổi bật để bạn Remix thử hoặc tự đăng tác phẩm đầu tiên từ Playground!"}
            </span>
          </div>
        )}

        {/* Lưới thẻ tác phẩm */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-emerald-100 bg-white p-4"
              />
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Không tìm thấy tác phẩm nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedItems.map((item) => {
              const isLiked = likedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenDetail(item)}
                    className="block w-full text-left cursor-pointer"
                  >
                    {item.thumbnail_data ? (
                      <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                        <img
                          src={item.thumbnail_data}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-800 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
                        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                          <Code2 className="h-3 w-3 text-emerald-400" />
                          <span>Xem trước mã (.bs)</span>
                        </div>
                        <pre className="whitespace-pre-wrap break-words text-slate-100 line-clamp-7">
                          {item.code.split("\n").slice(0, 8).join("\n")}
                        </pre>
                      </div>
                    )}

                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            CATEGORY_BADGES[item.category] ??
                            CATEGORY_BADGES.khac
                          }`}
                        >
                          {CATEGORY_LABELS[item.category] ?? "Khác"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatViDate(item.created_at)}
                        </span>
                      </div>
                      <h2 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-700">
                        {item.title}
                      </h2>
                      <p className="text-xs text-slate-600 line-clamp-2 min-h-[2rem]">
                        {item.description || "Tác phẩm Bamboo Script."}
                      </p>
                      <div className="text-[11px] font-medium text-slate-500">
                        Tác giả: <span className="text-slate-800">{item.author_name}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => handleLike(item)}
                        disabled={likingId === item.id}
                        title={isLiked ? "Bỏ thích" : "Thích"}
                        aria-pressed={isLiked}
                        className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 font-semibold transition cursor-pointer disabled:opacity-50 ${
                          isLiked
                            ? "bg-rose-50 text-rose-600"
                            : "text-slate-600 hover:bg-rose-50/70 hover:text-rose-600"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`}
                        />
                        {item.likes}
                      </button>
                      <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                        <GitFork className="h-3.5 w-3.5" />
                        {item.remixes}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemix(item)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <GitFork className="h-3.5 w-3.5" />
                      Remix
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Phân trang */}
        {!showingFallback && (page > 1 || hasMore) && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
            >
              Trang trước
            </button>
            <span className="text-xs font-semibold text-slate-600">
              Trang {page}
            </span>
            <button
              type="button"
              disabled={!hasMore}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
            >
              Trang sau
            </button>
          </div>
        )}
      </div>

      {/* Modal chi tiết tác phẩm */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      CATEGORY_BADGES[selectedItem.category] ??
                      CATEGORY_BADGES.khac
                    }`}
                  >
                    {CATEGORY_LABELS[selectedItem.category] ?? "Khác"}
                  </span>
                  <span className="text-xs text-slate-500">
                    bởi <strong className="text-slate-800">{selectedItem.author_name}</strong>
                  </span>
                </div>
                <h3 className="mt-1 truncate text-base sm:text-lg font-bold text-slate-900">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {selectedItem.thumbnail_data && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center">
                  <img
                    src={selectedItem.thumbnail_data}
                    alt={selectedItem.title}
                    className="max-h-72 w-auto object-contain"
                  />
                </div>
              )}

              {selectedItem.description && (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {selectedItem.description}
                </p>
              )}

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-3.5 py-2 text-[11px] text-slate-300">
                  <span className="font-semibold">Mã nguồn Bamboo Script (.bs)</span>
                  <span>{selectedItem.code.split("\n").length} dòng</span>
                </div>
                <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
                  {selectedItem.code}
                </pre>
              </div>
            </div>

            {likeError && (
              <div className="mx-5 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {likeError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLike(selectedItem)}
                  disabled={likingId === selectedItem.id}
                  title={likedIds.includes(selectedItem.id) ? "Bỏ thích" : "Thích"}
                  aria-pressed={likedIds.includes(selectedItem.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                    likedIds.includes(selectedItem.id)
                      ? "border-rose-300 bg-rose-50 text-rose-700"
                      : "border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-600"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${
                      likedIds.includes(selectedItem.id)
                        ? "fill-rose-500 text-rose-500"
                        : ""
                    }`}
                  />
                  {likedIds.includes(selectedItem.id) ? "Đã thích" : "Thích"} ({selectedItem.likes})
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyItemLink(selectedItem.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {copiedId === selectedItem.id ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  {copiedId === selectedItem.id ? "Đã chép link" : "Chép link"}
                </button>
              </div>

              <button
                type="button"
                disabled={remixing}
                onClick={() => handleRemix(selectedItem)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <GitFork className="h-4 w-4" />
                {remixing
                  ? "Đang mở..."
                  : "Remix / Chỉnh sửa trong Playground"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
