# wifi-tap

NFC 貼片用的 Wi-Fi 分享頁。純靜態網頁，沒有廣告、追蹤或外部連線。

1. 開啟網頁，輸入 Wi-Fi 名稱與密碼，產生貼片網址。
2. 把網址以 URL 記錄寫進 NFC 貼片（NTAG213/215/216）。
3. 訪客的手機靠近貼片，開啟網頁後按住 QR Code 加入網路，或複製密碼。

名稱與密碼只放在網址 `#` 之後，瀏覽器不會把這一段送到伺服器；拿到網址或讀到貼片的人都看得到密碼。

測試（macOS）：`mkdir -p /tmp/qr && node test/make_cases.js /tmp/qr && swift test/decode.swift /tmp/qr`
