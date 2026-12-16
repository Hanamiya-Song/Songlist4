# ツイキャスWebhook設定手順（配信開始・終了の自動検知）

配信を始めるとサイトのタイマーとログが自動で始まり、配信を終えると自動で止まって
「ログを書き込みますか？」の確認が出るようになります。
スマホ配信でも効くので、**配信開始と同時にGASを叩くスマホのショートカット操作は不要になります**
（サイトを配信者ログインした状態で開いておいてください）。

公式ドキュメント: https://apiv2-doc.twitcasting.tv/ （WebHook の項）

## 1. GASコードを貼り替える

1. 今使っているGASエディタを開き、コードを新しい `gas/Code.gs` の内容で全置き換えする
2. 先頭の設定行に値を入れる
   - `NOTION_TOKEN` / `DATABASE_ID` / `ADMIN_PASS`: 今のGASに書いてある値をそのまま移す
   - `TWITCASTING_WEBHOOK_TOKEN`: 自分で決めた長いランダム文字列（英数字30文字以上推奨）。あとでWebhook URLにも同じものを入れる
   - `TWITCASTING_CLIENT_ID` / `TWITCASTING_CLIENT_SECRET`: 手順2でアプリ登録して得た値
   - `TWITCASTING_USER_ID`: 自分のツイキャスの screen_id（URLの `twitcasting.tv/○○` の○○）または数値のユーザID
3. 「デプロイ」→「デプロイを管理」→ 既存デプロイを編集して**新しいバージョン**で更新する
   （新しいデプロイを作るとexec URLが変わってサイトと繋がらなくなるので注意）

## 2. ツイキャスにアプリケーションを登録する

1. ツイキャスにログインした状態で https://twitcasting.tv/developer.php を開く
2. 「Create New App」から新規アプリケーションを登録する
   - 名前・説明は自由（例: HanamiYa Songlist）
   - **WebHook URL** に次を入れる（トークンは手順1で決めたものと完全一致させる）

     ```
     https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec?token=<TWITCASTING_WEBHOOK_TOKEN>
     ```

   - Callback URL が必須項目の場合は、サイトのURL `https://hanamiya-song.github.io/Songlist4/` を入れる
     （この連携ではOAuthのアクセストークンは使わないため、コールバック先で何かする必要はない）
3. 登録後に表示される ClientID / ClientSecret を、手順1のGAS定数に入れる
   （ClientSecretは第三者に見せないこと。GitHubにも上げない）

※ アプリ登録画面の項目名・必須項目は公式ドキュメントに詳細がなく、画面で確認できた範囲で書いています。
画面の表示が違う場合は、その画面に合わせて読み替えてください。

## 3. Webhookを登録する（GASで1回だけ実行）

Webhook URLをアプリに登録しただけでは通知は来ません。対象ユーザとイベントの登録が別に必要です
（公式ドキュメントの Register WebHook: `POST /webhooks`）。

1. GASエディタで関数 `registerTwitcastingWebhook` を選んで「実行」する
2. 初回は権限の承認画面が出るので許可する
3. 実行ログに `Register WebHook: 201 ...`（または既に登録済みなら `200`）と出れば完了
   - `added_events` に `livestart` と `liveend` が含まれていればOK

## 4. 動作確認

1. サイトを配信者ログインした状態で開いておく（PCでもスマホでもよい）
2. ツイキャスで配信を始める → 数秒〜十数秒でサイトのタイマーが自動で動き出し、
   「配信開始を検知しました」と表示される
3. 配信を終える → サイトが自動で止まり、ログは画面に残ったまま
   「ツイキャスの最新の録画にログを書き込みますか？」の確認が出る
   （スマホ配信モードでは「ログをコピーしてツイキャスを開きますか？」になる）

うまく動かない場合は、まず手順3の実行ログと、GASの「実行数」画面に
`doPost` の実行記録が来ているかを確認してください。

## 注意点

- GASのウェブアプリはPOSTに対してリダイレクト（302）を返します。ツイキャスの
  ドキュメントには「30x系のリダイレクトには対応していない」とありますが、
  `doPost` 自体はリダイレクト応答の前に実行されるため、通知の受け取り自体は
  できる想定です（実機での確認はまだできていません）。
- Webhookの `signature` は検証方法が公式ドキュメントに書かれていないため、
  代わりにWebhook URL内の秘密トークンで照合しています。トークンを知っている人は
  偽の開始・終了通知を送れるので、URLを公開しないでください。
- サイトのSTARTを手で押した場合も今までどおり動きます。Webhookが後から来ても
  開始時刻とログは上書きされません。
