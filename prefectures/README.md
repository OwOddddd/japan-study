# prefectures：各縣篇

一縣一頁（`p/01.html`–`p/47.html`）加一覽頁（`index.html`）。和十個主題課程分開，有自己的樣式，不引用 `shared/` 的 CSS。

## 怎麼產生頁面

```
python -I -X utf8 prefectures/build.py
```

`build.py` 把下面幾樣合成 47 頁。**不要直接改 `p/` 裡的檔案**，會被下次產生蓋掉。

| 來源 | 內容 |
|---|---|
| `template.html` | 版型。`<!--CONTENT-->` 到 `<!--/CONTENT-->` 之間是內文範本（測試文字），寫內文時照它的結構 |
| `assets/data.js` | 縣名、讀音、地方、方塊地圖位置 |
| `content/NN.html` | 該縣寫好的內文。沒有這個檔的縣，頁面改放「內容準備中」與課程裡提到這個縣的課 |
| `../總管交接/各縣資料/基本資料.json` | 縣廳、面積、人口、舊國名與出處（總管查證過，不在 repo 裡） |
| `../總管交接/各縣資料/頁首照片.json` | 每縣預設頁首照片與署名 |
| `../總管交接/各縣資料/跨主題索引.json` | 各課提到哪些縣，用來產生相關課程連結 |

內文檔最後可以接一行 `<!--SOURCES-->`，後面是內文自己的資料來源 `<li>`（格式照 lesson-spec 的 `claims.md`）。這些排在頁尾資料來源最前面，出處編號從 1 起算。

## 外觀

跟主站共用 localStorage 的 `jp-skin`：路線圖＝`styles/station.css`、和柄＝`styles/fabric.css`、像素＝`styles/game.css`，簡潔用車站。麵包屑最後的切換鈕改的也是 `jp-skin`。共用的最低限度樣式在 `styles/base.css`，腳本在 `assets/pref.js`（外觀切換、方塊地圖、一覽頁清單、因果句出處上標）。

新增元件時三版各看一次。試作期沒選上的六版存在 `總管交接/各縣資料/試作樣式/`。

首頁的入口在 `shared/home.js` 的 `PREF`（三種外觀各一種形狀，簡潔外觀是一般清單）。
