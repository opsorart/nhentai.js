// ==UserScript==
// @name         nhentai 连续阅读
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  nhentai.net 上下滚动连续阅读
// @match        https://nhentai.net/g/*/
// @grant        GM_addStyle
// ==/UserScript==

(function () {
    'use strict';

    GM_addStyle(`
        #nh-overlay {
            position: fixed; inset: 0; z-index: 99999;
            background: #1a1a1a; overflow-y: auto;
            display: flex; flex-direction: column; align-items: center;
        }
        #nh-overlay img {
            display: block; max-width: 900px; width: 100%;
            height: auto; margin: 2px 0;
        }
        #nh-close {
            position: fixed; top: 10px; right: 10px; z-index: 100000;
            background: rgba(0,0,0,0.7); color: #fff; border: 1px solid #555;
            padding: 5px 12px; cursor: pointer; border-radius: 4px; font-size: 13px;
        }
        #nh-indicator {
            position: fixed; top: 10px; right: 70px; z-index: 100000;
            background: rgba(0,0,0,0.6); color: #fff;
            padding: 4px 10px; border-radius: 4px; font-size: 13px;
        }
        #nh-width {
            position: fixed; bottom: 16px; left: 16px; z-index: 100000;
            background: rgba(0,0,0,0.6); color: #fff;
            padding: 5px 10px; border-radius: 4px; font-size: 13px;
            display: flex; align-items: center; gap: 8px;
        }
        #nh-width input { width: 80px; }
    `);

    const m = location.pathname.match(/\/g\/(\d+)\/$/);
    if (!m) return;

    function getUrls() {
        const thumbs = document.querySelectorAll('.gallerythumb img, .thumb-container img, #thumbnail-container img');
        if (!thumbs.length) return [];
        return [...thumbs].map(img =>
            img.src
                .replace(/\/\/t\d*\.nhentai\.net\//, '//i.nhentai.net/')
                .replace(/(\d+)t\.(\w+)$/, '$1.$2')
        );
    }

    function openReader(urls) {
        const overlay = document.createElement('div');
        overlay.id = 'nh-overlay';
        const pages = urls.length;
        const imgEls = urls.map((src, idx) => {
            const img = document.createElement('img');
            img.src = src;
            img.loading = 'lazy';
            img.dataset.page = idx + 1;
            overlay.appendChild(img);
            return img;
        });

        const indicator = document.createElement('div');
        indicator.id = 'nh-indicator';
        indicator.textContent = `1 / ${pages}`;

        const closeBtn = document.createElement('button');
        closeBtn.id = 'nh-close';
        closeBtn.textContent = '✕ 关闭';
        closeBtn.onclick = () => {
            overlay.remove();
            closeBtn.remove();
            indicator.remove();
            widthCtrl.remove();
        };

        const widthCtrl = document.createElement('div');
        widthCtrl.id = 'nh-width';
        widthCtrl.innerHTML = `宽度: <input type="range" min="400" max="1600" value="900" step="50"> <span>900px</span>`;
        const range = widthCtrl.querySelector('input');
        const label = widthCtrl.querySelector('span');
        range.oninput = () => {
            label.textContent = range.value + 'px';
            imgEls.forEach(img => { img.style.maxWidth = range.value + 'px'; });
        };

        document.body.appendChild(overlay);
        document.body.appendChild(closeBtn);
        document.body.appendChild(indicator);
        document.body.appendChild(widthCtrl);

        const obs = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) indicator.textContent = `${e.target.dataset.page} / ${pages}`;
            });
        }, { root: overlay, threshold: 0.3 });
        imgEls.forEach(img => obs.observe(img));

        document.addEventListener('keydown', function onKey(e) {
            if (!document.getElementById('nh-overlay')) {
                document.removeEventListener('keydown', onKey);
                return;
            }
            if (e.key === 'ArrowDown' || e.key === 'PageDown') overlay.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' });
            else if (e.key === 'ArrowUp' || e.key === 'PageUp') overlay.scrollBy({ top: -window.innerHeight * 0.9, behavior: 'smooth' });
            else if (e.key === 'Home') overlay.scrollTo({ top: 0, behavior: 'smooth' });
            else if (e.key === 'End') overlay.scrollTo({ top: overlay.scrollHeight, behavior: 'smooth' });
            else if (e.key === 'Escape') closeBtn.click();
        });
    }

    const inject = () => {
        if (document.getElementById('nh-read-btn')) return;
        const target = document.querySelector('#actions, .buttons');
        if (!target) return;
        const btn = document.createElement('a');
        btn.id = 'nh-read-btn';
        btn.textContent = '连续阅读';
        btn.href = '#';
        btn.style.cssText = 'display:inline-block;margin:8px 0 0 8px;padding:6px 16px;background:#e91e63;color:#fff;border-radius:4px;font-size:14px;text-decoration:none;font-weight:bold;cursor:pointer;';
        btn.onclick = (e) => {
            e.preventDefault();
            const urls = getUrls();
            if (urls.length) openReader(urls);
        };
        target.appendChild(btn);
    };

    const obs = new MutationObserver(inject);
    obs.observe(document.body, { childList: true, subtree: true });
    inject();
})();
