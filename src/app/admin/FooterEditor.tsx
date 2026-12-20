import { useState } from "react";
import { Footer } from "../../components/Footer";
import type { SiteConfig } from "../../types/siteConfig";
import { ArrowUp, ArrowDown, Plus, Save } from "lucide-react";
type Data = SiteConfig["footer"];
export function FooterEditor({
  initial,
  disabled,
  changed,
  save,
}: {
  initial: Data;
  disabled: boolean;
  changed: (dirty: boolean) => void;
  save: (data: Data) => void;
}) {
  const [data, set] = useState(initial);
  function update(values: Partial<Data>) {
    set({ ...data, ...values });
    changed(true);
  }
  function field(
    key: Exclude<keyof Data, "references">,
    label: string,
    maxLength: number,
    type = "text",
  ) {
    const props = {
      name: key,
      required: true,
      maxLength,
      value: data[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => update({ [key]: e.target.value }),
    };
    return (
      <label>
        {label}
        {maxLength >= 400 ? (
          <textarea {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  }
  const refs = data.references;
  function move(i: number, j: number) {
    const next = refs.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    update({ references: next });
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(data);
        }}
      >
        <fieldset disabled={disabled} className="min-w-0">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="cmsEdit">
              <h2>Thương hiệu & Mô tả</h2>
              {field("brandName", "Tên thương hiệu", 100)}
              {field("brandHighlight", "Chữ nhấn màu", 100)}
              {field("description", "Mô tả ngắn", 400)}
              {field("copyright", "Dòng bản quyền", 300)}
              {field("disclaimer", "Miễn trừ trách nhiệm", 600)}
            </div>
            <div className="cmsEdit">
              <h2>Thông tin liên hệ</h2>
              {field("contactTitle", "Tiêu đề mục", 100)}
              {field("email", "Email", 160, "email")}
              {field("phone", "Số điện thoại", 32, "tel")}
              {field("address", "Địa chỉ", 300)}
            </div>
          </div>
          <div className="cmsEdit mt-4">
            <h2>Tài liệu tham khảo</h2>
            {field("referencesTitle", "Tiêu đề tài liệu", 100)}
            {refs.map((r, i) => (
              <div
                key={i}
                className="grid gap-2 md:grid-cols-[1fr_1fr_auto] items-center border-t border-white/10 py-2"
              >
                {(["label", "url"] as const).map((k) => (
                  <label key={k}>
                    {k === "label" ? "Tên tài liệu" : "URL (tùy chọn)"} {i + 1}
                    <input
                      type={k === "url" ? "url" : "text"}
                      required={k === "label"}
                      maxLength={k === "label" ? 300 : 2048}
                      value={r[k]}
                      onChange={(e) =>
                        update({
                          references: refs.map((v, j) =>
                            i === j ? { ...v, [k]: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={"Lên " + (i + 1)}
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    type="button"
                    aria-label={"Xuống " + (i + 1)}
                    disabled={i === refs.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update({ references: refs.filter((_, j) => j !== i) })
                    }
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              disabled={refs.length >= 60}
              onClick={() =>
                update({ references: [...refs, { label: "", url: "" }] })
              }
            >
              <Plus /> Thêm tài liệu
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between mt-6 gap-3">
            <h2>Xem trước trực tiếp</h2>
            <button className="cmsSave">
              <Save />
              Lưu cấu hình Footer
            </button>
          </div>
        </fieldset>
      </form>
      <Footer
        footer={data}
        availability={
          <div className="availability">
            <span>Sẵn sàng dùng ngoại tuyến</span>
          </div>
        }
      />
    </>
  );
}
