import type { Metadata } from "next";
import Link from "next/link";
import { contactUrl } from "@/lib/contact";

export const metadata: Metadata = { title: "プライバシーポリシー｜spot-diggz" };

export default function Privacy() {
  return (
    <main className="doc">
      <Link href="/">← 地図に戻る</Link>
      <h1>プライバシーポリシー</h1>
      <h2>取得する情報と使い道</h2>
      <ul>
        <li>
          アカウントを登録したとき: Googleアカウントの名前、メールアドレス、プロフィール画像のURL、利用者を識別するID、登録日時とログイン日時。本人の確認と、アカウントの管理に使います。
        </li>
        <li>
          問い合わせをしたとき: フォームに入力した内容。問い合わせへの対応と、施設情報の修正に使います。
        </li>
      </ul>
      <h2>保存しない情報</h2>
      <p>
        現在地は、距離を計算するためにブラウザの中だけで使い、送信も保存もしません。お気に入りは、利用者のブラウザにだけ保存します。
      </p>
      <h2>利用する外部サービス</h2>
      <p>次のサービスには、IPアドレスなどの通信に必要な情報が送られます。</p>
      <ul>
        <li>Firebase（Google）: サイトの配信、アカウントの管理。情報は国外のサーバーで扱われることがあります。</li>
        <li>OpenStreetMap: 地図の画像の表示</li>
        <li>国土地理院: 地名の検索。入力した地名を送信します。</li>
        <li>Googleフォーム: 問い合わせの受付</li>
      </ul>
      <h2>第三者への提供</h2>
      <p>法令で認められる場合を除き、本人の同意なく個人情報を第三者に提供しません。</p>
      <h2>削除</h2>
      <p>
        「案内」の「退会」を行うと、アカウントの情報を削除します。外部サービスの仕様により、完全に消えるまで時間がかかることがあります。開示、訂正、削除の依頼は、
        <a href={contactUrl} target="_blank" rel="noopener noreferrer">
          問い合わせフォーム
        </a>
        で受け付けます。
      </p>
      <h2>変更</h2>
      <p>内容を変更するときは、このページでお知らせします。</p>
    </main>
  );
}
