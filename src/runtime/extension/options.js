const select = document.querySelector("select");
const output = document.querySelector("output");
async function update(value) {
  try {
    select.value = await toolbarPreference(value);
    output.textContent = value ? "已保存" : "";
  } catch {
    output.textContent = "设置存储不可用";
  }
}
select.onchange = () => update(select.value);
void update();
