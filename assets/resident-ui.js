'use strict';
        const state = {
            isAdminAuthenticated: false,
            activeTab: 'home',
            activeAdminSubTab: 'config',
            verifiedResident: null, // { room, owner, phone, area }
            votingOpen: false,
            navConfig: { defaultHome: 'home', showVoting: true, showEval: true, showCandidates: true, showQA: true },
            attendance: { attended: 0, totalUnits: 0, pct: 0 },
            residentsList: [],
            evalCriteria: [],
            votingItems: [],
            votingEditRemovedFile: false,
            currentRatings: {},
            evaluations: [],
            incumbentBQT: [],
            candidates: [],
            likedCandidateIds: new Set(),
            candidatePublicFilter: 'ALL',
            adminCandStatusFilter: 'ALL',
            qaList: [],
            votingSelections: {}
        };

        function safeTimeMs(val) {
            if (!val) return 0;
            if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
            const t = new Date(val).getTime();
            return Number.isFinite(t) ? t : 0;
        }


        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }


        function stripVietnamese(str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toLowerCase()
                .trim();
        }


        function normalizePhone(raw) {
            if (raw === null || raw === undefined) return '';
            let s = String(raw).trim();
            // Handle Excel scientific notation like 9.34011365E+08
            if (/^\d+(\.\d+)?e\+\d+$/i.test(s)) {
                const num = Number(s);
                if (Number.isFinite(num)) s = String(Math.round(num));
            }
            s = s.replace(/[^\d+]/g, '');
            if (s.startsWith('+84')) s = '0' + s.slice(3);
            else if (s.startsWith('84') && s.length >= 11) s = '0' + s.slice(2);
            s = s.replace(/\D/g, '');
            if (s.length === 9 && /^[35789]/.test(s)) s = '0' + s;
            return s;
        }


        function autoConvertPhoneInput(el) {
            if (!el) return;
            const v = el.value;
            if (v.startsWith('+84')) {
                el.value = '0' + v.slice(3).replace(/\D/g, '');
            } else if (/^84[35789]\d{8}$/.test(v.replace(/\D/g, ''))) {
                el.value = '0' + v.replace(/\D/g, '').slice(2);
            }
        }


        function formatDateTimeVN(isoStr) {
            const d = isoStr ? new Date(isoStr) : new Date();
            if (isNaN(d.getTime())) return '';
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const mo = String(d.getMonth() + 1).padStart(2, '0');
            const yy = d.getFullYear();
            return `${hh}:${mm} - ${dd}/${mo}/${yy}`;
        }


        function showToast(msg, type = 'success') {
            const container = document.getElementById('toastContainer');
            if (!container) return;
            const colors = {
                success: 'bg-slate-900 text-white border-emerald-500',
                error: 'bg-rose-900 text-white border-rose-400',
                info: 'bg-slate-800 text-white border-sky-400'
            };
            const icons = {
                success: 'fa-circle-check text-emerald-400',
                error: 'fa-triangle-exclamation text-rose-300',
                info: 'fa-circle-info text-sky-400'
            };
            const div = document.createElement('div');
            div.className = `pointer-events-auto px-4 py-3 rounded-2xl border-l-4 shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2.5 transition-all ${colors[type] || colors.info}`;
            div.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-base shrink-0"></i><span>${escapeHtml(msg)}</span>`;
            container.appendChild(div);
            setTimeout(() => {
                div.style.opacity = '0';
                div.style.transform = 'translateY(8px)';
                setTimeout(() => div.remove(), 220);
            }, 3400);
        }

        // ====================================================================
        // 3. INDEXEDDB WITH SAFE TIMEOUT (iOS SAFARI PROOF)
        // ====================================================================

        function setOnlineSyncStatus(mode, labelText = '') {
            const badge = document.getElementById('cloudStatusBadge');
            const textEl = document.getElementById('cloudStatusText');
            const blobBadge = document.getElementById('vercelBlobBadge');
            const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

            if (mode === 'syncing') {
                if (badge) badge.className = 'hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 transition';
                if (textEl) textEl.textContent = labelText || 'Đang đồng bộ online...';
                if (blobBadge) {
                    blobBadge.textContent = 'Đang Đồng Bộ...';
                    blobBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-400 text-slate-950';
                }
            } else if (mode === 'synced') {
                if (badge) badge.className = 'hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition';
                if (textEl) textEl.textContent = labelText || `Đã đồng bộ (${timeStr})`;
                if (blobBadge) {
                    blobBadge.textContent = `Đã Đồng Bộ (${timeStr})`;
                    blobBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-400 text-slate-950';
                }
            } else {
                if (badge) badge.className = 'hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 transition';
                if (textEl) textEl.textContent = labelText || 'Chưa kết nối máy chủ';
            }
        }


        window.switchTab = function(tabName) {
            const validTabs = ['home', 'voting', 'evaluation', 'candidates', 'regulations', 'qa'];
            const target = validTabs.includes(tabName) ? tabName : 'home';
            state.activeTab = target;
            document.querySelectorAll('.tab-view').forEach(sec => sec.classList.remove('active'));
            const activeSection = document.getElementById(`view-${target}`);
            if (activeSection) activeSection.classList.add('active');

            document.querySelectorAll('[data-nav]').forEach(btn => {
                const active = btn.dataset.nav === target;
                btn.classList.toggle('active', active);
                if(active)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
            });
            const more=document.getElementById('appBottomMore');
            more?.classList.toggle('active', ['candidates','qa'].includes(target));
            window.toggleMobileMenu(false);

            
            if (target === 'home') renderHomeEvalAnalytics();
            if (target === 'candidates') { renderIncumbentBQT(); renderCandidates(); }
            if (target === 'voting') { updateVotingGateUI(); renderVotingItems(); }
            if (target === 'qa') renderQA();
            if (target === 'regulations') window.loadRegulationDrafts?.();

            window.scrollTo({ top: 0, behavior: 'smooth' });
        };


        window.goToDefaultHome = function() {
            const def = state.navConfig?.defaultHome || 'home';
            switchTab(def);
        };


        window.toggleMobileMenu = function(forceState) {
            const drawer = document.getElementById('mobileMenuDrawer');
            if (!drawer) return;
            const open=typeof forceState==='boolean'?forceState:drawer.classList.contains('hidden');
            drawer.classList.toggle('hidden',!open);
            document.getElementById('appMenuOverlay')?.classList.toggle('hidden',!open);
            document.body?.classList.toggle('app-menu-open',open);
            for(const id of ['appHeaderMenu','appBottomMore'])document.getElementById(id)?.setAttribute('aria-expanded',String(open));
        };


        function syncVerificationAcrossTabs() {
            const res = state.verifiedResident;
            const isVerified = Boolean(res);
            const qaRoom=document.getElementById("qaRoomInput");if(qaRoom)qaRoom.value=res?.room||"";
            const summaryText = isVerified
                ? `Căn ${res.room} • ${res.owner}`
                : '';

            // 1. Voting Tab UI
            document.getElementById('votingVerifyForm')?.classList.toggle('hidden', isVerified);
            document.getElementById('votingVerifiedBanner')?.classList.toggle('hidden', !isVerified);
            document.getElementById('btnResetVotingVerify')?.classList.toggle('hidden', !isVerified);
            const voteText = document.getElementById('votingVerifiedText');
            if (voteText) voteText.textContent = summaryText;

            const voteAlert = document.getElementById('votingNeedVerifyAlert');
            const voteList = document.getElementById('votingItemsList');
            const voteBtn = document.getElementById('btnSubmitVoting');
            if (voteAlert) voteAlert.classList.toggle('hidden', isVerified);
            if (voteList) {
                voteList.classList.toggle('opacity-60', !isVerified);
                voteList.classList.toggle('pointer-events-none', !isVerified);
            }
            if (voteBtn) voteBtn.disabled = !isVerified;

            // 2. Evaluation Tab UI
            document.getElementById('evalVerifyForm')?.classList.toggle('hidden', isVerified);
            document.getElementById('evalVerifiedBanner')?.classList.toggle('hidden', !isVerified);
            document.getElementById('btnResetEvalVerify')?.classList.toggle('hidden', !isVerified);
            const evalText = document.getElementById('evalVerifiedText');
            if (evalText) evalText.textContent = summaryText;

            const evalList = document.getElementById('evalCriteriaFormList');
            const evalCommentWrap = document.getElementById('evalCommentWrapper');
            const evalBtn = document.getElementById('btnSubmitEval');
            if (evalList) {
                evalList.classList.toggle('opacity-60', !isVerified);
                evalList.classList.toggle('pointer-events-none', !isVerified);
            }
            if (evalCommentWrap) {
                evalCommentWrap.classList.toggle('opacity-60', !isVerified);
                evalCommentWrap.classList.toggle('pointer-events-none', !isVerified);
            }
            if (evalBtn) evalBtn.disabled = !isVerified;

            // 3. Candidates Tab UI
            document.getElementById('candVerifyForm')?.classList.toggle('hidden', isVerified);
            document.getElementById('candVerifiedBanner')?.classList.toggle('hidden', !isVerified);
            document.getElementById('btnResetCandVerify')?.classList.toggle('hidden', !isVerified);
            const candText = document.getElementById('candVerifiedText');
            if (candText) candText.textContent = summaryText;

            const candLockNotice = document.getElementById('candRegisterLockNotice');
            const candRegForm = document.getElementById('candidateRegisterForm');
            if (candLockNotice) candLockNotice.classList.toggle('hidden', isVerified);
            if (candRegForm) {
                candRegForm.classList.toggle('opacity-60', !isVerified);
                candRegForm.classList.toggle('pointer-events-none', !isVerified);
            }
            if (isVerified) {
                const candRoom = document.getElementById('candRoomInput');
                const candPhone = document.getElementById('candPhoneInput');
                if (candRoom && !candRoom.value) candRoom.value = res.room;
                if (candPhone && !candPhone.value) candPhone.value = "";
            }

            renderCandidates();
            window.syncRegulationAuth?.();
        }


        window.resetAllVerifications = function() {
            residentToken = ''; state.votingSelections = {}; state.verifiedResident = null; state.currentRatings={}; state.likedCandidateIds=new Set(); state.nominationIds=new Set();
            ["candRoomInput","candPhoneInput"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
            ['voteRoomInput', 'votePhoneInput', 'evalRoomInput', 'evalPhoneInput', 'candVerifyRoomInput', 'candVerifyPhoneInput'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            syncVerificationAcrossTabs();renderIncumbentBQT();
            showToast('Đã đặt lại trạng thái xác thực. Mời nhập thông tin căn hộ khác.', 'info');
        };


        window.syncEvalPeriod = function(val) {
            const sel1 = document.getElementById('evalPeriodInput');
            const sel2 = document.getElementById('evalPeriodVerifiedSelect');
            if (sel1) sel1.value = val;
            if (sel2) sel2.value = val;
        };


        window.scrollToCandidateVerify = function() {
            const sec = document.getElementById('candidateVerifySection');
            sec?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setTimeout(() => document.getElementById('candVerifyRoomInput')?.focus(), 350);
        };

        // ====================================================================
        // 7. VOTING MODULE (CUSTOM CONTENT + FILE ATTACHMENTS + PREVIEW)
        // ====================================================================

        function updateVotingGateUI() {
            const isOpen = state.votingOpen === true;
            const pill = document.getElementById('votingStatusPill');
            const lockedBox = document.getElementById('votingLockedNotice');
            const previewDocs = document.getElementById('votingPreviewDocsSection');
            const wrapper = document.getElementById('votingItemsWrapper');
            const adminDesc = document.getElementById('adminVotingGateDesc');

            if (isOpen) {
                if (pill) {
                    pill.className = 'px-3 py-1.5 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start';
                    pill.innerHTML = '<i class="fa-solid fa-lock-open mr-1"></i> Đang Mở Biểu Quyết';
                }
                lockedBox?.classList.add('hidden');
                previewDocs?.classList.add('hidden');
                wrapper?.classList.remove('hidden');
                if (adminDesc) adminDesc.textContent = 'Trạng thái hiện tại: ĐANG MỞ — Toàn bộ cư dân có thể biểu quyết sau khi xác thực.';
            } else {
                if (pill) {
                    pill.className = 'px-3 py-1.5 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 self-start';
                    pill.innerHTML = '<i class="fa-solid fa-lock mr-1"></i> Đang Tạm Khóa';
                }
                lockedBox?.classList.remove('hidden');
                previewDocs?.classList.remove('hidden');
                wrapper?.classList.add('hidden');
                if (adminDesc) adminDesc.textContent = 'Trạng thái hiện tại: ĐANG TẠM KHÓA — Cư dân chỉ xem trước nội dung & tài liệu tờ trình.';
            }
        }


        function getAttachmentIconClass(name, type) {
            const s = `${name || ''} ${type || ''}`.toLowerCase();
            if (s.includes('pdf')) return 'fa-file-pdf text-rose-600';
            if (s.includes('xls') || s.includes('sheet') || s.includes('csv')) return 'fa-file-excel text-emerald-600';
            if (s.includes('doc') || s.includes('word')) return 'fa-file-word text-sky-600';
            if (s.includes('image') || /\.(jpg|jpeg|png|webp)$/.test(s)) return 'fa-file-image text-amber-600';
            return 'fa-file-lines text-indigo-600';
        }


        function renderAttachmentChipHtml(item) {
            if (!item || !item.attachmentUrl) return '';
            const iconCls = getAttachmentIconClass(item.attachmentName, item.attachmentType);
            const label = item.attachmentName || 'Tài liệu đính kèm';
            return `
                <div class="pt-1.5 flex flex-wrap items-center gap-2 pointer-events-auto">
                    <button type="button" onclick="openDocumentPreview('${item.id}')"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-extrabold transition">
                        <i class="fa-solid ${iconCls}"></i>
                        <span class="max-w-[220px] truncate">${escapeHtml(label)}</span>
                        <span class="px-1.5 py-0.5 rounded bg-sky-600 text-white text-[10px]">Xem / Tải</span>
                    </button>
                </div>
            `;
        }


        function renderVotingItems() {
            const items = state.votingItems;
            const subtitle = document.getElementById('votingSubtitleText');
            if (subtitle) {
                subtitle.textContent = `Gồm ${items.length} nội dung tờ trình quan trọng. Yêu cầu xác thực thông tin cư dân và cổng biểu quyết đang mở.`;
            }
            const countBadge = document.getElementById('votingPreviewCountBadge');
            if (countBadge) countBadge.textContent = `${items.length} nội dung`;

            // 1. Read-only preview list (visible even when voting is locked)
            const previewContainer = document.getElementById('votingPreviewDocsList');
            if (previewContainer) {
                previewContainer.innerHTML = items.map((item, idx) => `
                    <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                        <div class="text-xs sm:text-sm font-extrabold text-slate-900">
                            <span class="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 mr-1.5 font-extrabold">Mục ${idx + 1}</span>
                            ${escapeHtml(item.title)}
                        </div>
                        ${item.detail ? `<p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${escapeHtml(item.detail)}</p>` : ''}
                        ${renderAttachmentChipHtml(item)}
                    </div>
                `).join('');
            }

            // 2. Interactive voting cards (when voting gate is open)
            const container = document.getElementById('votingItemsList');
            if (!container) return;
            container.innerHTML = items.map((item, idx) => {
                const key = item.id || `v_${idx + 1}`;
                const chosen = state.votingSelections[key] || '';
                return `
                    <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div class="space-y-1.5 flex-1 min-w-0">
                            <div class="text-xs sm:text-sm font-extrabold text-slate-800">
                                <span class="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 mr-1.5 font-extrabold">Mục ${idx + 1}</span>
                                ${escapeHtml(item.title)}
                            </div>
                            ${item.detail ? `<p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${escapeHtml(item.detail)}</p>` : ''}
                            ${renderAttachmentChipHtml(item)}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="selectVotingOption('${key}','agree')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${chosen === 'agree' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300'}">Tán thành</button>
                            <button type="button" onclick="selectVotingOption('${key}','disagree')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${chosen === 'disagree' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-600 border-slate-300'}">Không tán thành</button>
                            <button type="button" onclick="selectVotingOption('${key}','other')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${chosen === 'other' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white text-slate-600 border-slate-300'}">Ý kiến khác</button>
                        </div>
                    </div>
                `;
            }).join('');
        }


        window.openDocumentPreview = function(itemId) {
            const item = state.votingItems.find(x => x.id === itemId);
            if (!item || !item.attachmentUrl) return;
            const modal = document.getElementById('docPreviewModal');
            const titleEl = document.getElementById('docPreviewTitle');
            const dlBtn = document.getElementById('docPreviewDownloadBtn');
            const tabBtn = document.getElementById('docPreviewNewTabBtn');
            const body = document.getElementById('docPreviewBody');

            const name = item.attachmentName || 'Tai_lieu_HNNCC_'+(state.meetingYear||2026);
            const url = item.attachmentUrl;
            const lower = `${name} ${item.attachmentType || ''} ${url}`.toLowerCase();

            if (titleEl) titleEl.textContent = name;
            if (dlBtn) { dlBtn.href = url; dlBtn.setAttribute('download', name); }
            if (tabBtn) tabBtn.href = url;

            if (body) {
                if (lower.includes('image') || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(lower) || url.startsWith('data:image/')) {
                    body.innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(name)}" class="max-w-full max-h-[72vh] rounded-2xl shadow-md object-contain" />`;
                } else if (lower.includes('pdf') || url.startsWith('data:application/pdf')) {
                    body.innerHTML = `<iframe src="${escapeHtml(url)}" sandbox="allow-same-origin" referrerpolicy="no-referrer" class="w-full h-[72vh] rounded-xl border border-slate-200 bg-white"></iframe>`;
                } else {
                    const iconCls = getAttachmentIconClass(name, item.attachmentType);
                    body.innerHTML = `
                        <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-md space-y-3 shadow-sm">
                            <i class="fa-solid ${iconCls} text-5xl"></i>
                            <div class="font-extrabold text-slate-900 text-sm break-all">${escapeHtml(name)}</div>
                            <p class="text-xs text-slate-500">Định dạng tệp này cần tải về thiết bị hoặc mở ở tab mới để xem đầy đủ nội dung.</p>
                            <div class="flex justify-center gap-2 pt-2">
                                <a href="${escapeHtml(url)}" download="${escapeHtml(name)}" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">
                                    <i class="fa-solid fa-download mr-1"></i> Tải Tài Liệu
                                </a>
                                <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold">
                                    <i class="fa-solid fa-up-right-from-square mr-1"></i> Mở Tab Mới
                                </a>
                            </div>
                        </div>
                    `;
                }
            }
            if (modal) modal.style.display = 'flex';
        };


        window.closeDocumentPreviewModal = function() {
            const modal = document.getElementById('docPreviewModal');
            const body = document.getElementById('docPreviewBody');
            if (modal) modal.style.display = 'none';
            if (body) body.innerHTML = '';
        };


        window.selectVotingOption = function(key, val) {
            state.votingSelections[key] = val;
            renderVotingItems();
        };


        function renderEvalCriteriaForm() {
            const container = document.getElementById('evalCriteriaFormList');
            const heading = document.getElementById('evalCriteriaStepHeading');
            if (heading) {
                heading.innerHTML = `<i class="fa-solid fa-list-check text-emerald-600"></i> Bước 2: Chấm Điểm ${state.evalCriteria.length} Tiêu Chuẩn Nghiệp Vụ Vận Hành`;
            }
            if (!container) return;
            container.innerHTML = state.evalCriteria.map(crit => {
                const score = state.currentRatings[crit.id] || 0;
                state.currentRatings[crit.id] = score;
                const starsHtml = [1, 2, 3, 4, 5].map(n => `
                    <button type="button" onclick="setRating('${crit.id}', ${n})" class="star-btn text-2xl ${n <= score ? 'text-amber-400' : 'text-slate-300'}" aria-label="${n} sao">
                        <i class="fa-solid fa-star"></i>
                    </button>
                `).join('');
                return `
                    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="font-extrabold text-sm text-slate-900">${escapeHtml(crit.title)}</div>
                                <p class="text-xs text-slate-500 mt-1">${escapeHtml(crit.desc)}</p>
                            </div>
                            <span class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs shrink-0">${score} ★</span>
                        </div>
                        <div class="flex items-center gap-2 pt-1">${starsHtml}</div>
                    </div>
                `;
            }).join('');
            updateEvalLiveAvg();
        }


        window.setRating = function(critId, score) {
            state.currentRatings[critId] = score;
            renderEvalCriteriaForm();
        };


        function updateEvalLiveAvg() {
            const el = document.getElementById('evalLiveAvgPreview');
            if (!el || state.evalCriteria.length === 0) return;
            const total = state.evalCriteria.reduce((acc, c) => acc + (Number(state.currentRatings[c.id]) || 0), 0);
            const avg = (total / state.evalCriteria.length).toFixed(1);
            el.textContent = `${avg} ★`;
        }


        function playSuccessChime() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const now = ctx.currentTime;
                [523.25, 659.25, 783.99].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + i * 0.08);
                    gain.gain.setValueAtTime(0.001, now + i * 0.08);
                    gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.08 + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + i * 0.08);
                    osc.stop(now + i * 0.08 + 0.3);
                });
            } catch (e) {}
        }


        function launchCelebrationConfetti() {
            const canvas = document.getElementById('confettiCanvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            const colors = ['#10b981', '#f59e0b', '#0ea5e9', '#ec4899', '#8b5cf6'];
            const particles = Array.from({ length: 75 }, () => ({
                x: Math.random() * canvas.width,
                y: -20 - Math.random() * 140,
                w: 6 + Math.random() * 6,
                h: 6 + Math.random() * 6,
                vx: (Math.random() - 0.5) * 5,
                vy: 3 + Math.random() * 5,
                rot: Math.random() * 360,
                vrot: (Math.random() - 0.5) * 10,
                color: colors[Math.floor(Math.random() * colors.length)]
            }));
            const start = performance.now();
            function frame(now) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                if (now - start > 2400) return;
                particles.forEach(p => {
                    p.x += p.vx;
                    p.y += p.vy;
                    p.rot += p.vrot;
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate((p.rot * Math.PI) / 180);
                    ctx.fillStyle = p.color;
                    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                    ctx.restore();
                });
                requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        }


        function showEvaluationSuccessModal(record) {
            const modal = document.getElementById('evalSuccessModal');
            const box = document.getElementById('evalReceiptBox');
            if (box) {
                const pct = Math.round((record.avg / 5) * 100);
                box.innerHTML = `
                    <div class="flex justify-between"><span class="text-slate-500">Mã Căn Hộ:</span><strong class="text-slate-900">${escapeHtml(record.room)}</strong></div>
                    <div class="flex justify-between"><span class="text-slate-500">Chủ Sở Hữu:</span><strong class="text-slate-900">${escapeHtml(record.owner)}</strong></div>
                    <div class="flex justify-between"><span class="text-slate-500">Kỳ Đánh Giá:</span><strong class="text-emerald-700">${escapeHtml(record.period)}</strong></div>
                    <div class="flex justify-between"><span class="text-slate-500">Điểm Trung Bình:</span><strong class="text-amber-600">${record.avg.toFixed(1)} ★ (${pct}%)</strong></div>
                    <div class="flex justify-between"><span class="text-slate-500">Thời Gian Ghi Nhận:</span><strong class="text-slate-800">${formatDateTimeVN(record.updatedAt)}</strong></div>
                `;
            }
            if (modal) modal.style.display = 'flex';
        }


        window.closeEvaluationSuccessModal = function() {
            const modal = document.getElementById('evalSuccessModal');
            if (modal) modal.style.display = 'none';
        };

        // ====================================================================
        // 9. HOME ANALYTICS & PUBLIC PARTICIPANT TABLE
        // ====================================================================

        window.renderHomeEvalAnalytics = function() {
            const periodVal = document.getElementById('homePeriodFilter')?.value || 'ALL';
            const filtered = periodVal === 'ALL'
                ? state.evaluations
                : state.evaluations.filter(e => e.period === periodVal);

            const heading = document.getElementById('homeCriteriaHeading');
            if (heading) {
                heading.innerHTML = `<i class="fa-solid fa-chart-column text-emerald-600"></i> Phân Tích Chất Lượng ${state.evalCriteria.length} Tiêu Chuẩn Vận Hành`;
            }

            // KPIs
            const totalEvals = filtered.length;
            const overallAvg = totalEvals > 0
                ? filtered.reduce((acc, e) => acc + (Number(e.avg) || 0), 0) / totalEvals
                : 0;
            const satisfactionPct = totalEvals > 0 ? Math.round((overallAvg / 5) * 100) : 0;

            const elSat = document.getElementById('kpiSatisfactionPct');
            const elTot = document.getElementById('kpiTotalEvals');
            const elAvg = document.getElementById('kpiAvgStars');
            if (elSat) elSat.textContent = `${satisfactionPct}%`;
            if (elTot) elTot.textContent = String(totalEvals);
            if (elAvg) elAvg.textContent = `Trung bình: ${overallAvg.toFixed(1)} / 5.0 ★`;

            // Criteria cards
            const grid = document.getElementById('homeCriteriaGrid');
            if (grid) {
                grid.innerHTML = state.evalCriteria.map(crit => {
                    let sum = 0, cnt = 0;
                    filtered.forEach(ev => {
                        const val = ev.scores?.[crit.id];
                        if (val) { sum += Number(val); cnt++; }
                    });
                    const avg = cnt > 0 ? sum / cnt : 0;
                    const pct = cnt > 0 ? Math.round((avg / 5) * 100) : 0;
                    const pass = pct >= 80;
                    return `
                        <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                            <div class="flex items-start justify-between gap-2">
                                <div class="font-extrabold text-xs sm:text-sm text-slate-900">${escapeHtml(crit.title)}</div>
                                <span class="px-2 py-0.5 rounded-lg text-[11px] font-black shrink-0 ${cnt === 0 ? 'bg-slate-200 text-slate-600' : (pass ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800')}">${pct}%</span>
                            </div>
                            <div class="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                                <div class="h-full rounded-full transition-all duration-500 ${pass ? 'bg-emerald-500' : 'bg-amber-500'}" style="width:${pct}%"></div>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-bold text-slate-500">
                                <span>Điểm TB: <strong class="text-slate-800">${avg.toFixed(1)} ★</strong></span>
                                <span>SLA Mục tiêu: <strong class="text-emerald-700">≥ 80%</strong></span>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            // Public Participant Table
            const badge = document.getElementById('homeParticipantCountBadge');
            if (badge) badge.innerHTML = `<i class="fa-solid fa-shield-check"></i> ${filtered.length} phiếu đã ghi nhận`;

            const tbody = document.getElementById('homeParticipantTableBody');
            if (tbody) {
                if (filtered.length === 0) {
                    tbody.innerHTML = `<tr class="participant-empty"><td colspan="7" class="py-8 text-center text-slate-400 font-semibold">Chưa có phiếu đánh giá nào trong kỳ này. Mời Quý Cư dân tham gia đánh giá!</td></tr>`;
                } else {
                    tbody.innerHTML = filtered.map((ev, idx) => {
                        const pct = Math.round(((Number(ev.avg) || 0) / 5) * 100);
                        const isNew = idx === 0 && (Date.now() - safeTimeMs(ev.updatedAt) < 120000);
                        return `
                            <tr class="participant-row ${isNew ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}">
                                <td data-label="Phiếu số" class="participant-number py-3 px-3 font-bold text-slate-500"><div class="participant-value">${idx + 1}</div></td>
                                <td data-label="Mã căn hộ" class="py-3 px-3 font-black text-slate-900">
                                    <div class="participant-value">${escapeHtml(ev.room || "Ẩn danh")}
                                    ${isNew ? '<span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-black">MỚI</span>' : ''}</div>
                                </td>
                                <td data-label="Chủ sở hữu" class="py-3 px-3 font-semibold text-slate-700"><div class="participant-value">${escapeHtml(ev.owner || 'Ẩn danh')}</div></td>
                                <td data-label="Kỳ đánh giá" class="py-3 px-3"><div class="participant-value"><span class="participant-period px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">${escapeHtml(ev.period)}</span></div></td>
                                <td data-label="Điểm TB / SLA" class="py-3 px-3">
                                    <div class="participant-value participant-score"><span class="font-black text-amber-600">${Number(ev.avg || 0).toFixed(1)} ★</span>
                                    <span class="ml-1 text-[11px] font-bold ${pct >= 80 ? 'text-emerald-700' : 'text-rose-600'}">(${pct}%)</span></div>
                                </td>
                                <td data-label="Ý kiến nhận xét" class="participant-comment py-3 px-3 text-slate-600" title="${escapeHtml(ev.comment)}"><div class="participant-value">${escapeHtml(ev.comment || '—')}</div></td>
                                <td data-label="Thời gian ghi nhận" class="participant-time py-3 px-3 text-[11px] text-slate-500">
                                    <div class="participant-value"><div>${formatDateTimeVN(ev.updatedAt || ev.createdAt)}</div>
                                    <span class="participant-confirmed text-[10px] font-bold text-emerald-700"><i class="fa-solid fa-lock mr-0.5"></i>Đã ghi nhận</span></div>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            }
        };

        // ====================================================================
        // 10. CANDIDATES 2027-2030 & INCUMBENT BQT 2025-2027
        // ====================================================================

        function compressImageToDataURL(file, maxSize = 360) {
            return new Promise((resolve) => {
                if (!file) return resolve('');
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let w = img.width, h = img.height;
                        if (w > h && w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; }
                        else if (h >= w && h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; }
                        canvas.width = w; canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        resolve(canvas.toDataURL('image/jpeg', 0.78));
                    };
                    img.onerror = () => resolve('');
                    img.src = e.target.result;
                };
                reader.onerror = () => resolve('');
                reader.readAsDataURL(file);
            });
        }


        window.previewCandidateImage = async function(input, previewId) {
            const file = input?.files?.[0];
            if (!file) return;
            const dataUrl = await compressImageToDataURL(file, 300);
            const img = document.getElementById(previewId);
            if (img && dataUrl) img.src = dataUrl;
        };


        window.renderIncumbentBQT = function() {
            const pubGrid = document.getElementById('publicIncumbentGrid');
            const badge = document.getElementById('incumbentCountBadge');
            if (badge) badge.textContent = `${state.incumbentBQT.length} thành viên`;

            if (pubGrid) {
                if (state.incumbentBQT.length === 0) {
                    pubGrid.innerHTML = `<div class="col-span-full text-center py-6 text-xs text-slate-400">Chưa có danh sách Ban Quản Trị đương nhiệm.</div>`;
                } else {
                    pubGrid.innerHTML = state.incumbentBQT.map(m => `
                        <div class="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 flex items-start gap-3.5">
                            <img src="${escapeHtml(m.avatar || '/assets/avatar.svg')}" alt="${escapeHtml(m.name)}"
                                class="w-14 h-14 rounded-2xl object-cover border-2 border-amber-300 shrink-0" />
                            <div class="min-w-0">
                                <div class="font-extrabold text-sm text-slate-900 truncate">${escapeHtml(m.name)}</div>
                                <div class="text-[11px] font-bold text-amber-800">${escapeHtml(m.position)} • Căn ${escapeHtml(m.room)}</div>
                                <p class="text-xs text-slate-600 mt-1 line-clamp-2">${escapeHtml(m.bio || '')}</p>
                                ${m.nominationOpen ? `<button type="button" data-nominate="${escapeHtml(m.id)}" ${state.nominationIds?.has(m.id)?'disabled':''} class="mt-3 px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">${state.nominationIds?.has(m.id)?'Đã đề cử':state.verifiedResident?'Đề cử tái nhiệm':'Xác thực để đề cử'}</button>` : '<span class="block mt-2 text-xs text-slate-500">Chưa mở đề cử</span>'}
                            </div>
                        </div>
                    `).join('');
                    pubGrid.querySelectorAll('[data-nominate]').forEach(b=>b.onclick=()=>window.nominateIncumbent(b.dataset.nominate,b));
                }
            }

            const adminList = document.getElementById('adminIncumbentList');
            if (adminList) {
                adminList.innerHTML = state.incumbentBQT.map(m => {
                    const alreadyOnBoard = state.candidates.some(c => c.sourceIncumbentId === m.id);
                    return `
                        <div class="rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3 bg-white">
                            <div class="flex items-center gap-3 min-w-0">
                                <img src="${escapeHtml(m.avatar || '/assets/avatar.svg')}" class="w-11 h-11 rounded-xl object-cover shrink-0" />
                                <div class="min-w-0">
                                    <div class="font-extrabold text-xs sm:text-sm text-slate-900 truncate">${escapeHtml(m.name)}</div>
                                    <div class="text-[11px] text-slate-500 truncate">${escapeHtml(m.position)} • Căn ${escapeHtml(m.room)}</div>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="pushIncumbentToNomination('${m.id}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold ${alreadyOnBoard ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-500 text-slate-950'}">
                                    ${alreadyOnBoard ? 'Cập Nhật Đề Cử' : 'Đưa Lên Đề Cử'}
                                </button>
                                <button type="button" onclick="editIncumbentMember('${m.id}')" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" onclick="deleteIncumbentMember('${m.id}')" class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        };


        window.setCandidateFilter = function(val) {
            state.candidatePublicFilter = val;
            document.querySelectorAll('.cand-filter-btn').forEach(btn => {
                const active = btn.dataset.candFilter === val;
                btn.className = `cand-filter-btn px-3 py-1.5 rounded-xl text-xs font-bold ${active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`;
            });
            renderCandidates();
        };


        window.renderCandidates = function() {
            const approved = state.candidates.filter(c => (c.status || 'approved') === 'approved' && (!c.nominationTerm || c.nominationTerm === state.candidateTerm));
            const kpiEl = document.getElementById('kpiApprovedCands');
            if (kpiEl) kpiEl.textContent = String(approved.length);

            const totalLikes = approved.reduce((acc, c) => acc + (Number(c.likes) || 0), 0);
            const sumEl = document.getElementById('candidateTotalLikesSummary');
            if (sumEl) sumEl.textContent = `Tổng lượt tín nhiệm tham khảo: ${totalLikes} lượt • ${approved.length} ứng viên đã duyệt`;

            const filtered = state.candidatePublicFilter === 'ALL'
                ? approved
                : approved.filter(c => c.type === state.candidatePublicFilter);

            const sorted = [...filtered].sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0));
            const grid = document.getElementById('publicCandidatesGrid');
            if (!grid) return;

            if (sorted.length === 0) {
                grid.innerHTML = `<div class="col-span-full py-10 text-center text-sm text-slate-400 font-semibold">Chưa có ứng viên nào được duyệt trong nhóm này.</div>`;
                return;
            }

            grid.innerHTML = sorted.map((c, idx) => {
                const likes = Number(c.likes) || 0;
                const pct = totalLikes > 0 ? Math.round((likes / totalLikes) * 100) : 0;
                const isLiked = state.likedCandidateIds.has(c.id);
                const rankBadge = idx < 3 && likes > 0
                    ? `<span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">#${idx + 1} Top</span>`
                    : '';
                const typeColor = c.type === 'TV BQT Cũ Tái Đề Cử'
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : (c.type === 'Tự Ứng Cử' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-sky-100 text-sky-800 border-sky-200');
                const isVerified = Boolean(state.verifiedResident);

                return `
                    <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4">
                        <div class="space-y-3">
                            <div class="flex items-start gap-3.5">
                                <img src="${escapeHtml(c.avatar || '/assets/avatar.svg')}" alt="${escapeHtml(c.name)}"
                                    class="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0" />
                                <div class="min-w-0 flex-1">
                                    <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                        <span class="px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${typeColor}">${escapeHtml(c.type || 'Tự Ứng Cử')}</span>
                                        ${rankBadge}
                                    </div>
                                    <h4 class="font-black text-base text-slate-900 truncate">${escapeHtml(c.name)}</h4>
                                    <div class="text-xs font-bold text-slate-500">Căn ${escapeHtml(c.room)} • ${escapeHtml(c.role || 'Cư dân')}</div>
                                </div>
                            </div>
                            <p class="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">${escapeHtml(c.bio || '')}</p>
                        </div>

                        <div class="space-y-2.5 pt-2 border-t border-slate-100">
                            <div class="flex items-center justify-between text-xs font-bold">
                                <span class="text-slate-600"><i class="fa-solid fa-heart text-rose-500 mr-1"></i> ${likes} lượt tín nhiệm</span>
                                <span class="text-emerald-700">${pct}% tham khảo</span>
                            </div>
                            <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div class="h-full bg-gradient-to-r from-emerald-500 to-sky-500 rounded-full" style="width:${pct}%"></div>
                            </div>
                            <button type="button" onclick="toggleLikeCandidate('${c.id}')"
                                class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 ${
                                    !isVerified
                                        ? 'bg-slate-100 text-slate-500 hover:bg-amber-50 hover:text-amber-800'
                                        : (isLiked ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm' : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200')
                                }">
                                <i class="fa-solid ${!isVerified ? 'fa-lock' : (isLiked ? 'fa-heart' : 'fa-thumbs-up')}"></i>
                                <span>${!isVerified ? 'Xác thực để Thích' : (isLiked ? 'Đã Tín Nhiệm (Nhấn để bỏ)' : 'Thích / Tín Nhiệm')}</span>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        };


        window.renderQA = function() {
            const box = document.getElementById('publicQAList');
            if (!box) return;
            if (state.qaList.length === 0) {
                box.innerHTML = `<div class="py-8 text-center text-sm text-slate-400 font-semibold">Chưa có câu hỏi nào. Mời Quý Cư dân gửi câu hỏi thảo luận!</div>`;
                return;
            }
            box.innerHTML = state.qaList.map(q => `
                <div class="rounded-2xl border border-slate-200 p-4 space-y-2 bg-white">
                    <div class="flex items-center justify-between text-xs">
                        <span class="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-extrabold">Căn ${escapeHtml(q.room)}</span>
                        <span class="text-slate-400">${formatDateTimeVN(q.createdAt)}</span>
                    </div>
                    <div class="qa-message text-sm font-bold text-slate-800">${escapeHtml(q.content)}</div>
                    ${q.reply ? `
                        <div class="qa-message rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs sm:text-sm text-emerald-950">
                            <span class="font-extrabold text-emerald-700"><i class="fa-solid fa-shield-halved mr-1"></i>Phản hồi BQT:</span> ${escapeHtml(q.reply)}
                        </div>
                    ` : `<div class="text-xs italic text-amber-600">Đang chờ Ban Quản Trị phản hồi...</div>`}
                </div>
            `).join('');
        };


        function updateAttendanceHeaderUI() {
            const att = Number(state.attendance.attended) || 0;
            const tot = Math.max(1, Number(state.attendance.totalUnits) || 650);
            const pct = Math.min(100, Math.round((att / tot) * 100));
            state.attendance.pct = pct;

            const pill = document.getElementById('headerAttendancePill');
            if (pill) pill.innerHTML = `<span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1"></span>${pct}%`;
            const kpiPct = document.getElementById('kpiAttendancePct');
            const kpiSub = document.getElementById('kpiAttendanceSub');
            if (kpiPct) kpiPct.textContent = `${pct}%`;
            if (kpiSub) kpiSub.textContent = `${att} / ${tot} căn hộ tham dự`;

            const inAtt = document.getElementById('adminAttendedInput');
            const inTot = document.getElementById('adminTotalUnitsInput');
            if (inAtt) inAtt.value = att;
            if (inTot) inTot.value = tot;
        }


        function applyNavConfigUI() {
            const cfg = state.navConfig || {};
            const map = { voting: cfg.showVoting !== false, evaluation: cfg.showEval !== false, candidates: cfg.showCandidates !== false, qa: cfg.showQA !== false };
            Object.entries(map).forEach(([key, visible]) => {
                document.querySelectorAll(`[data-nav="${key}"],[data-quick-nav="${key}"]`).forEach(btn=>btn.classList.toggle('hidden',!visible));
            });
            const sel = document.getElementById('adminDefaultHomeSelect');
            if (sel) sel.value = cfg.defaultHome || 'home';
            if (document.getElementById('chkNavVoting')) document.getElementById('chkNavVoting').checked = map.voting;
            if (document.getElementById('chkNavEval')) document.getElementById('chkNavEval').checked = map.evaluation;
            if (document.getElementById('chkNavCandidates')) document.getElementById('chkNavCandidates').checked = map.candidates;
            if (document.getElementById('chkNavQA')) document.getElementById('chkNavQA').checked = map.qa;
        }


        window.copyQuickLink = function(tabName) {
            const url = `${window.location.origin}${window.location.pathname}#${tabName}`;
            navigator.clipboard?.writeText(url).then(() => showToast(`Đã sao chép đường dẫn: ${url}`, 'success')).catch(() => showToast(url, 'info'));
        };


        function renderAllViews() {
            applyNavConfigUI();
            updateVotingGateUI();
            updateAttendanceHeaderUI();
            renderVotingItems();
            renderEvalCriteriaForm();
            renderHomeEvalAnalytics();
            renderIncumbentBQT();
            renderCandidates();
            renderQA();
            
        }

        // ====================================================================
        // 12. OPTIONAL NON-BLOCKING FIREBASE REAL-TIME SYNC
        // ====================================================================

document.addEventListener('keydown',e=>{if(e.key==='Escape')window.toggleMobileMenu(false)});
if(window.matchMedia){const media=window.matchMedia('(min-width: 768px)');media.addEventListener?.('change',e=>{if(e.matches)window.toggleMobileMenu(false)})}
