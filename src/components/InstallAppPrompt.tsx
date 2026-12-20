"use client";
import { useEffect, useRef } from "react";
import { Share, PlusSquare, Download, X } from "lucide-react";
import { BrandLogo, BrandText } from "./BrandLogo";
import { useAIModal } from "./AIAssistantDrawer";
export function InstallAppPrompt() {
  const { pwa } = useAIModal();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pwa.visible && !pwa.installed) ref.current?.showModal();
    else ref.current?.close();
  }, [pwa.visible, pwa.installed]);
  return (
    <dialog
      className="installSheet"
      ref={ref}
      aria-label="Cài đặt App"
      onCancel={() => pwa.show(false)}
      onClick={(e) => {
        if (e.target === ref.current) pwa.show(false);
      }}
    >
      <div>
        <button
          className="exit"
          onClick={() => pwa.show(false)}
          aria-label="Đóng cài đặt"
        >
          <X />
        </button>
        <BrandLogo size={68} />
        <h2>Cài <BrandText /></h2>
        {pwa.ios ? (
          <ol>
            <li>
              <Share />
              1. Trong Safari, bấm Chia sẻ trên thanh công cụ.
            </li>
            <li>
              <PlusSquare />
              2. Chọn “Thêm vào MH chính” (Add to Home Screen), rồi bấm “Thêm”.
            </li>
          </ol>
        ) : (
          <>
            <p>Tra cứu và ôn thẻ khi không có mạng sau lần tải đầu tiên.</p>
            {pwa.available ? (
              <button className="cta" onClick={pwa.install}>
                <Download />
                Cài đặt ngay
              </button>
            ) : (
              <p>
                {pwa.failed ? "Không mở được hộp thoại cài đặt. " : ""}Mở menu
                trình duyệt và chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình
                chính” nếu có.
              </p>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
