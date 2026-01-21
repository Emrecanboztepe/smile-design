// 🔧 ACIL ÇÖZÜM: Backend güvenlik güncellemesi sonrası token temizleme
// Bu scripti tarayıcı console'una yapıştırın (F12 -> Console)

console.log('🔧 Oturum temizleniyor...');

// 1. LocalStorage temizle
localStorage.clear();
console.log('✅ LocalStorage temizlendi');

// 2. SessionStorage temizle
sessionStorage.clear();
console.log('✅ SessionStorage temizlendi');

// 3. Tüm cookie'leri temizle
document.cookie.split(";").forEach(function (c) {
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
});
console.log('✅ Cookies temizlendi');

// 4. NextAuth session cookie'lerini özel olarak temizle
const cookiesToClear = [
    'next-auth.session-token',
    'next-auth.csrf-token',
    'next-auth.callback-url',
    '__Secure-next-auth.session-token',
    '__Host-next-auth.csrf-token'
];

cookiesToClear.forEach(cookieName => {
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
});
console.log('✅ NextAuth cookies temizlendi');

// 5. Sayfayı yenile ve giriş sayfasına yönlendir
console.log('🔄 Giriş sayfasına yönlendiriliyor...');
setTimeout(() => {
    window.location.href = '/auth/signin';
}, 1000);

console.log('✅ Tamamlandı! 1 saniye içinde yönlendirileceksiniz...');
