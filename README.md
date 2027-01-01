# 둘이 맞고

https://sweetinsam-boop.github.io/hwatoo/ : 초대 링크 하나로 두 사람이 각자 폰에서 치는 맞고. 설치와 가입이 없습니다.

- 방을 만든 폰이 패를 돌리고 판정합니다. 상대 폰에는 그 사람이 봐도 되는 것만 보냅니다.
- 정해진 판돈으로 시작하고 한쪽 돈이 떨어지면 끝납니다. 게임 안에서만 쓰는 돈입니다.
- 두 폰은 무료 공개 MQTT 중계 서버 세 곳으로 동시에 연결하고, 내용은 초대 링크 안의 열쇠로 암호화합니다(AES-GCM).
- `engine.js` 규칙, `net.js` 연결, `sound.js` 효과음(즉석 합성), `app.js` 화면. 파일을 고치면 `index.html`의 `?v=`를 올립니다.
- 시험: `node tests/test_rules.js`, `npm i --no-save playwright aedes@2 ws@8 && node tests/test_ui.js`
- 화투 그림은 Spenĉjo, 위키미디어 공용, CC BY-SA 4.0(`cards/LICENSE.txt`). 글꼴은 이스트씨독도체, OFL(`FONT-LICENSE.txt`).
