import { useState } from "preact/hooks";
import { saveBlob } from "../downloads/queue";
import { sessionKeys } from "../ai/config-store";
import { backup, transfer } from "./transfer";
import { clearAllLocalData } from "./repositories";
export function DataControls({ close }: { close: () => void }) {
  const [message, setMessage] = useState(""),
    [pending, setPending] = useState("");
  async function perform(operation: () => Promise<void>) {
    try {
      await operation();
    } catch {
      setPending("");
      setMessage("操作失败，请检查备份格式、敏感字段和存储配额。");
    }
  }
  return (
    <details>
      <summary>备份、迁移与清除</summary>
      <p>
        包含学习记录、目录与任务历史。请仅导入自己的备份。相同标识保留本机数据。导入后重新打开工作区。
      </p>
      <fieldset>
        <button
          onClick={() =>
            void perform(async () =>
              saveBlob(
                new Blob([await backup()], { type: "application/json" }),
                "petite-grace-backup.json",
              ),
            )
          }
        >
          导出备份
        </button>
        <input
          aria-label="选择备份"
          type="file"
          accept=".json"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            setPending("");
            if (!file) return;
            void perform(async () => {
              if (file.size > 32 * 1024 * 1024) throw new Error();
              const text = await file.text();
              const { added, conflicts } = await transfer(text);
              setMessage("将新增 " + added + " 项，跳过 " + conflicts + " 项冲突");
              setPending(added ? text : "");
            });
          }}
        />
        {pending && (
          <button
            onClick={() =>
              void perform(async () => {
                const result = await transfer(pending, true);
                setMessage("已导入 " + result.added + " 项");
                setPending("");
              })
            }
          >
            确认导入
          </button>
        )}
        <button
          onClick={() => {
            if (
              confirm(
                "永久清除当前站点的全部 Petite Grace 学习记录、历史密钥和设置？请先导出备份并关闭其他标签页。",
              )
            )
              void perform(async () => {
                close();
                sessionKeys.clear();
                localStorage.removeItem("pg-shortcut");
                await clearAllLocalData();
                location.reload();
              });
          }}
        >
          清除本地数据
        </button>
      </fieldset>
      <p role="status">{message}</p>
    </details>
  );
}
