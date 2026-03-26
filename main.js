// 노트북 자산 관리 시스템 - 메인 JavaScript

// 관리자 권한 관리 클래스
class AdminManager {
    constructor() {
        this.adminPassword = "laptop-admin-2024!@#"; // 실제 환경에서는 더 복잡하게 설정
        this.sessionTimeout = 30 * 60 * 1000; // 30분 (밀리초)
        this.isAdmin = false;
        this.sessionTimer = null;
        this.countdownTimer = null;
        this.loginTime = null;
        
        this.init();
    }

    // 초기화
    init() {
        // 세션 스토리지에서 관리자 상태 확인
        const adminData = sessionStorage.getItem('adminSession');
        if (adminData) {
            try {
                const session = JSON.parse(adminData);
                const now = Date.now();
                
                // 세션이 아직 유효한지 확인
                if (now - session.loginTime < this.sessionTimeout) {
                    this.isAdmin = true;
                    this.loginTime = session.loginTime;
                    this.startSessionTimer();
                    this.updateUI();
                } else {
                    // 세션 만료
                    this.logout();
                }
            } catch (error) {
                console.error('세션 데이터 파싱 오류:', error);
                this.logout();
            }
        }
        
        this.setupEventListeners();
    }

    // 이벤트 리스너 설정
    setupEventListeners() {
        // 관리자 로그인 버튼
        const adminLoginBtn = document.getElementById('adminLoginBtn');
        if (adminLoginBtn) {
            adminLoginBtn.addEventListener('click', () => this.openLoginModal());
        }

        // 관리자 로그아웃 버튼
        const adminLogoutBtn = document.getElementById('adminLogoutBtn');
        if (adminLogoutBtn) {
            adminLogoutBtn.addEventListener('click', () => this.logout());
        }

        // 로그인 모달 관련
        const closeAdminModal = document.getElementById('closeAdminModal');
        if (closeAdminModal) {
            closeAdminModal.addEventListener('click', () => this.closeLoginModal());
        }

        const cancelAdminLogin = document.getElementById('cancelAdminLogin');
        if (cancelAdminLogin) {
            cancelAdminLogin.addEventListener('click', () => this.closeLoginModal());
        }

        const adminLoginForm = document.getElementById('adminLoginForm');
        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // ESC 키로 모달 닫기
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeLoginModal();
            }
        });

        // 모달 외부 클릭시 닫기
        const adminLoginModal = document.getElementById('adminLoginModal');
        if (adminLoginModal) {
            adminLoginModal.addEventListener('click', (e) => {
                if (e.target.id === 'adminLoginModal') this.closeLoginModal();
            });
        }
    }

    // 로그인 모달 열기
    openLoginModal() {
        const modal = document.getElementById('adminLoginModal');
        if (modal) {
            modal.classList.remove('hidden');
            document.getElementById('adminPassword').focus();
        }
    }

    // 로그인 모달 닫기
    closeLoginModal() {
        const modal = document.getElementById('adminLoginModal');
        if (modal) {
            modal.classList.add('hidden');
            document.getElementById('adminPassword').value = '';
            document.getElementById('adminLoginError').classList.add('hidden');
        }
    }

    // 로그인 처리
    handleLogin(e) {
        e.preventDefault();
        
        const password = document.getElementById('adminPassword').value;
        const errorDiv = document.getElementById('adminLoginError');
        
        if (password === this.adminPassword) {
            // 로그인 성공
            this.isAdmin = true;
            this.loginTime = Date.now();
            
            // 세션 저장
            sessionStorage.setItem('adminSession', JSON.stringify({
                loginTime: this.loginTime
            }));
            
            this.closeLoginModal();
            this.startSessionTimer();
            this.updateUI();
            
            // 성공 메시지
            if (window.laptopManager) {
                window.laptopManager.showToast('관리자 로그인 성공! 30분간 관리자 권한이 유지됩니다.');
            }
        } else {
            // 로그인 실패
            errorDiv.classList.remove('hidden');
            document.getElementById('adminPassword').value = '';
            document.getElementById('adminPassword').focus();
        }
    }

    // 로그아웃
    logout() {
        this.isAdmin = false;
        this.loginTime = null;
        
        // 세션 데이터 삭제
        sessionStorage.removeItem('adminSession');
        
        // 타이머 정리
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
            this.sessionTimer = null;
        }
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }
        
        this.updateUI();
        
        // 로그아웃 메시지
        if (window.laptopManager) {
            window.laptopManager.showToast('관리자 로그아웃되었습니다.', 'info');
        }
    }

    // 세션 타이머 시작
    startSessionTimer() {
        // 기존 타이머 정리
        if (this.sessionTimer) clearTimeout(this.sessionTimer);
        if (this.countdownTimer) clearInterval(this.countdownTimer);
        
        const remainingTime = this.sessionTimeout - (Date.now() - this.loginTime);
        
        if (remainingTime <= 0) {
            this.logout();
            return;
        }
        
        // 자동 로그아웃 타이머
        this.sessionTimer = setTimeout(() => {
            this.logout();
            if (window.laptopManager) {
                window.laptopManager.showToast('관리자 세션이 만료되어 자동 로그아웃되었습니다.', 'warning');
            }
        }, remainingTime);
        
        // 카운트다운 표시 타이머
        this.updateCountdown();
        this.countdownTimer = setInterval(() => {
            this.updateCountdown();
        }, 1000);
    }

    // 카운트다운 업데이트
    updateCountdown() {
        const timerElement = document.getElementById('adminTimer');
        if (!timerElement || !this.isAdmin) return;
        
        const remainingTime = this.sessionTimeout - (Date.now() - this.loginTime);
        
        if (remainingTime <= 0) {
            this.logout();
            return;
        }
        
        const minutes = Math.floor(remainingTime / 60000);
        const seconds = Math.floor((remainingTime % 60000) / 1000);
        
        timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    // UI 업데이트
    updateUI() {
        // 관리자 상태 표시
        const adminStatus = document.getElementById('adminStatus');
        const adminLoginBtn = document.getElementById('adminLoginBtn');
        const adminLogoutBtn = document.getElementById('adminLogoutBtn');
        
        if (this.isAdmin) {
            if (adminStatus) adminStatus.classList.remove('hidden');
            if (adminLoginBtn) adminLoginBtn.classList.add('hidden');
            if (adminLogoutBtn) adminLogoutBtn.classList.remove('hidden');
        } else {
            if (adminStatus) adminStatus.classList.add('hidden');
            if (adminLoginBtn) adminLoginBtn.classList.remove('hidden');
            if (adminLogoutBtn) adminLogoutBtn.classList.add('hidden');
        }
        
        // 권한별 버튼 표시/숨김
        this.updateButtonVisibility();
    }

    // 버튼 표시/숨김 업데이트
    updateButtonVisibility() {
        // 등록/업로드 버튼들
        const addBtn = document.getElementById('addBtn');
        const bulkUploadBtn = document.getElementById('bulkUploadBtn');
        
        // 수정/삭제 버튼들 (동적으로 생성되므로 매번 검색)
        const editButtons = document.querySelectorAll('.edit-btn, [onclick*="openEditModal"]');
        const deleteButtons = document.querySelectorAll('.delete-btn, [onclick*="openDeleteModal"]');
        
        if (this.isAdmin) {
            // 관리자 모드: 모든 버튼 표시
            if (addBtn) addBtn.style.display = 'flex';
            if (bulkUploadBtn) bulkUploadBtn.style.display = 'flex';
            editButtons.forEach(btn => btn.style.display = 'inline-block');
            deleteButtons.forEach(btn => btn.style.display = 'inline-block');
        } else {
            // 일반 모드: 등록/수정/삭제 버튼 숨김
            if (addBtn) addBtn.style.display = 'none';
            if (bulkUploadBtn) bulkUploadBtn.style.display = 'none';
            editButtons.forEach(btn => btn.style.display = 'none');
            deleteButtons.forEach(btn => btn.style.display = 'none');
        }
    }

    // 권한 확인 메서드
    hasPermission() {
        return this.isAdmin;
    }

    // 권한 필요 작업 실행
    requirePermission(action, message = '이 작업은 관리자 권한이 필요합니다.') {
        if (!this.isAdmin) {
            if (window.laptopManager) {
                window.laptopManager.showToast(message, 'error');
            }
            return false;
        }
        return true;
    }
}

class LaptopManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.totalItems = 0;
        this.currentEditId = null;
        this.currentDeleteId = null;
        this.searchQuery = '';
        this.excelData = [];
        this.validExcelData = [];
        this.excelErrors = [];
        this.assetSearchData = [];
        this.filteredAssetData = [];
        this.assetSearchQuery = '';

        // 관리자 매니저 초기화
        this.adminManager = new AdminManager();
        
        this.initializeEventListeners();
        this.loadLaptops();
    }

    // 이벤트 리스너 초기화
    initializeEventListeners() {
        // 등록 버튼
        document.getElementById('addBtn').addEventListener('click', () => this.openAddModal());
        
        // 모달 관련
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('laptopForm').addEventListener('submit', (e) => this.handleSubmit(e));
        
        // 삭제 모달
        document.getElementById('cancelDeleteBtn').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => this.confirmDelete());
        
        // 검색
        document.getElementById('searchInput').addEventListener('input', (e) => this.handleSearch(e));
        document.getElementById('refreshBtn').addEventListener('click', () => this.refreshData());
        
        // 자산번호 조회 관련
        try {
            const assetSearchBtn = document.getElementById('assetSearchBtn');
            console.log('자산번호 조회 버튼:', assetSearchBtn);
            if (assetSearchBtn) {
                assetSearchBtn.addEventListener('click', () => {
                    console.log('자산번호 조회 버튼 클릭됨');
                    this.openAssetSearchModal();
                });
            }
            
            const closeAssetSearchModal = document.getElementById('closeAssetSearchModal');
            if (closeAssetSearchModal) {
                closeAssetSearchModal.addEventListener('click', () => this.closeAssetSearchModal());
            }
            
            const closeAssetSearchBtn = document.getElementById('closeAssetSearchBtn');
            if (closeAssetSearchBtn) {
                closeAssetSearchBtn.addEventListener('click', () => this.closeAssetSearchModal());
            }
            
            const assetSearchInput = document.getElementById('assetSearchInput');
            if (assetSearchInput) {
                assetSearchInput.addEventListener('input', (e) => this.handleAssetSearch(e));
            }
            
            const clearAssetSearch = document.getElementById('clearAssetSearch');
            if (clearAssetSearch) {
                clearAssetSearch.addEventListener('click', () => this.clearAssetSearch());
            }
            
            const exportAssetList = document.getElementById('exportAssetList');
            if (exportAssetList) {
                exportAssetList.addEventListener('click', () => this.exportAssetList());
            }
        } catch (error) {
            console.error('자산번호 조회 이벤트 리스너 등록 오류:', error);
        }
        
        // 필터 버튼 이벤트는 모달이 열릴 때 동적으로 추가됨
        
        // 엑셀 업로드 관련
        document.getElementById('bulkUploadBtn').addEventListener('click', () => this.openBulkUploadModal());
        document.getElementById('downloadTemplateBtn').addEventListener('click', () => this.downloadTemplate());
        document.getElementById('closeBulkModal').addEventListener('click', () => this.closeBulkUploadModal());
        document.getElementById('cancelBulkBtn').addEventListener('click', () => this.closeBulkUploadModal());
        document.getElementById('uploadBtn').addEventListener('click', () => this.processBulkUpload());
        
        // 파일 입력 및 드래그앤드롭
        document.getElementById('excelFileInput').addEventListener('change', (e) => this.handleFileSelect(e));
        this.setupDragAndDrop();
        
        // 데이터 초기화 관련 이벤트
        document.getElementById('resetDataBtn').addEventListener('click', () => this.openResetConfirmModal());
        document.getElementById('closeResetModal').addEventListener('click', () => this.closeResetConfirmModal());
        document.getElementById('cancelResetBtn').addEventListener('click', () => this.closeResetConfirmModal());
        document.getElementById('confirmResetBtn').addEventListener('click', () => this.executeDataReset());
        document.getElementById('confirmReset').addEventListener('change', (e) => this.updateResetButtonState());
        document.getElementById('resetPassword').addEventListener('input', (e) => this.updateResetButtonState());
        
        // 모달 외부 클릭시 닫기
        document.getElementById('laptopModal').addEventListener('click', (e) => {
            if (e.target.id === 'laptopModal') this.closeModal();
        });
        document.getElementById('deleteModal').addEventListener('click', (e) => {
            if (e.target.id === 'deleteModal') this.closeDeleteModal();
        });
        
        // ESC 키로 모달 닫기
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeDeleteModal();
                this.closeBulkUploadModal();
                this.closeAssetSearchModal();
            }
        });
        
        // 엑셀 업로드 모달 외부 클릭시 닫기
        document.getElementById('bulkUploadModal').addEventListener('click', (e) => {
            if (e.target.id === 'bulkUploadModal') this.closeBulkUploadModal();
        });
        
        // 자산번호 조회 모달 외부 클릭시 닫기
        document.getElementById('assetSearchModal').addEventListener('click', (e) => {
            if (e.target.id === 'assetSearchModal') this.closeAssetSearchModal();
        });
        
        // 데이터 초기화 모달 외부 클릭시 닫기
        document.getElementById('resetConfirmModal').addEventListener('click', (e) => {
            if (e.target.id === 'resetConfirmModal') this.closeResetConfirmModal();
        });
    }

    // 노트북 목록 로드
    async loadLaptops() {
        try {
            console.log('=== 노트북 목록 로드 시작 ===');
            this.showLoading(true);
            const url = `tables/laptops?page=${this.currentPage}&limit=${this.itemsPerPage}${this.searchQuery ? `&search=${encodeURIComponent(this.searchQuery)}` : ''}`;
            console.log('요청 URL:', url);
            
            const response = await fetch(url);
            console.log('응답 상태:', response.status, response.statusText);
            
            if (!response.ok) {
                throw new Error('데이터를 불러오는데 실패했습니다.');
            }
            
            const data = await response.json();
            console.log('받은 데이터:', data);
            console.log('노트북 개수:', data.data?.length || 0);
            
            if (data.data && data.data.length > 0) {
                console.log('첫 번째 노트북 데이터:', data.data[0]);
            }
            
            this.totalItems = data.total || 0;
            this.renderLaptops(data.data || []);
            this.renderPagination();
            this.updateTotalCount();
            
        } catch (error) {
            console.error('Error loading laptops:', error);
            this.showToast('데이터를 불러오는데 실패했습니다.', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    // 노트북 목록 렌더링
    renderLaptops(laptops) {
        const listContainer = document.getElementById('laptopList');
        const emptyState = document.getElementById('emptyState');
        
        if (laptops.length === 0) {
            listContainer.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        listContainer.innerHTML = laptops.map(laptop => this.createLaptopCard(laptop)).join('');
        
        // 관리자 UI 업데이트
        if (this.adminManager) {
            this.adminManager.updateButtonVisibility();
        }
    }

    // 기존 데이터 마이그레이션 (새로운 필드 호환성)
    migrateLaptopData(laptop) {
        const migrated = {
            ...laptop,
            pc_name: laptop.pc_name || laptop.asset_number || 'Unknown-PC',
            installation_location: laptop.installation_location || '미지정'
        };
        
        // 마이그레이션 디버깅 (첫 번째 카드만)
        if (!laptop.pc_name) {
            console.log('=== 데이터 마이그레이션 ===');
            console.log('원본 데이터:', laptop);
            console.log('마이그레이션 결과:', migrated);
            console.log('PC 이름 설정:', migrated.pc_name);
        }
        
        return migrated;
    }

    // 노트북 카드 생성
    createLaptopCard(laptop) {
        // 기존 데이터 호환성을 위한 마이그레이션
        const normalizedLaptop = this.migrateLaptopData(laptop);
        const formattedDate = this.formatDate(normalizedLaptop.purchase_date);
        
        return `
            <div class="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <div class="flex items-center mb-2">
                            <i class="fas fa-laptop text-blue-600 mr-2"></i>
                            <h3 class="text-lg font-semibold text-gray-900">${this.escapeHtml(normalizedLaptop.pc_name)}</h3>
                        </div>
                        
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                            <div>
                                <span class="text-gray-500">자산번호:</span>
                                <span class="ml-2 text-gray-900 font-medium">${this.escapeHtml(normalizedLaptop.asset_number)}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">모델:</span>
                                <span class="ml-2 text-gray-900 font-medium">${this.escapeHtml(normalizedLaptop.model)}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">시리얼번호:</span>
                                <span class="ml-2 text-gray-900 font-mono">${this.escapeHtml(normalizedLaptop.serial_number)}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">취득날짜:</span>
                                <span class="ml-2 text-gray-900">${formattedDate}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">부서:</span>
                                <span class="ml-2 text-gray-900 font-medium">${this.escapeHtml(normalizedLaptop.department || '미지정')}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">사용자:</span>
                                <span class="ml-2 text-gray-900 font-medium">${this.escapeHtml(normalizedLaptop.user_name)}</span>
                            </div>
                            <div>
                                <span class="text-gray-500">설치위치:</span>
                                <span class="ml-2 text-gray-900 font-medium">${this.escapeHtml(normalizedLaptop.installation_location)}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex space-x-2 ml-4">
                        <button onclick="laptopManager.openEditModal('${normalizedLaptop.id}')" 
                                class="edit-btn p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="수정"
                                style="${this.adminManager && this.adminManager.hasPermission() ? '' : 'display: none;'}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="laptopManager.openDeleteModal('${normalizedLaptop.id}')" 
                                class="delete-btn p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="삭제"
                                style="${this.adminManager && this.adminManager.hasPermission() ? '' : 'display: none;'}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // 페이지네이션 렌더링
    renderPagination() {
        const container = document.getElementById('paginationContainer');
        const totalPages = Math.ceil(this.totalItems / this.itemsPerPage);
        
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }
        
        let pagination = '<div class="flex items-center space-x-2">';
        
        // 이전 페이지
        if (this.currentPage > 1) {
            pagination += `<button onclick="laptopManager.goToPage(${this.currentPage - 1})" 
                          class="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">
                          <i class="fas fa-chevron-left"></i>
                          </button>`;
        }
        
        // 페이지 번호
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, startPage + 4);
        
        if (startPage > 1) {
            pagination += `<button onclick="laptopManager.goToPage(1)" class="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">1</button>`;
            if (startPage > 2) {
                pagination += '<span class="px-2">...</span>';
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const active = i === this.currentPage ? 'bg-blue-600 text-white' : 'border-gray-300 hover:bg-gray-50';
            pagination += `<button onclick="laptopManager.goToPage(${i})" 
                          class="px-3 py-1 border rounded ${active}">${i}</button>`;
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pagination += '<span class="px-2">...</span>';
            }
            pagination += `<button onclick="laptopManager.goToPage(${totalPages})" 
                          class="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">${totalPages}</button>`;
        }
        
        // 다음 페이지
        if (this.currentPage < totalPages) {
            pagination += `<button onclick="laptopManager.goToPage(${this.currentPage + 1})" 
                          class="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">
                          <i class="fas fa-chevron-right"></i>
                          </button>`;
        }
        
        pagination += '</div>';
        container.innerHTML = pagination;
    }

    // 페이지 이동
    goToPage(page) {
        this.currentPage = page;
        this.loadLaptops();
    }

    // 검색 처리
    handleSearch(e) {
        this.searchQuery = e.target.value.trim();
        this.currentPage = 1;
        
        // 디바운싱
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.loadLaptops();
        }, 300);
    }

    // 데이터 새로고침
    refreshData() {
        document.getElementById('searchInput').value = '';
        this.searchQuery = '';
        this.currentPage = 1;
        this.loadLaptops();
    }

    // 등록 모달 열기
    openAddModal() {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            return;
        }
        
        this.currentEditId = null;
        document.getElementById('modalTitle').textContent = '노트북 등록';
        document.getElementById('submitBtn').textContent = '등록';
        document.getElementById('laptopForm').reset();
        document.getElementById('laptopModal').classList.remove('hidden');
        document.getElementById('pcName').focus();
    }

    // 수정 모달 열기
    async openEditModal(id) {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            return;
        }
        
        try {
            const response = await fetch(`tables/laptops/${id}`);
            if (!response.ok) throw new Error('데이터를 불러올 수 없습니다.');
            
            const laptop = await response.json();
            this.currentEditId = id;
            
            document.getElementById('modalTitle').textContent = '노트북 수정';
            document.getElementById('submitBtn').textContent = '수정';
            document.getElementById('laptopId').value = laptop.id;
            document.getElementById('pcName').value = laptop.pc_name || '';
            document.getElementById('assetNumber').value = laptop.asset_number;
            document.getElementById('model').value = laptop.model;
            document.getElementById('serialNumber').value = laptop.serial_number;
            document.getElementById('purchaseDate').value = this.formatDateForInput(laptop.purchase_date);
            document.getElementById('department').value = laptop.department || '';
            document.getElementById('userName').value = laptop.user_name;
            document.getElementById('installationLocation').value = laptop.installation_location || '';
            
            document.getElementById('laptopModal').classList.remove('hidden');
            document.getElementById('pcName').focus();
            
        } catch (error) {
            console.error('Error loading laptop:', error);
            this.showToast('데이터를 불러오는데 실패했습니다.', 'error');
        }
    }

    // 모달 닫기
    closeModal() {
        document.getElementById('laptopModal').classList.add('hidden');
        document.getElementById('laptopForm').reset();
        this.currentEditId = null;
    }

    // 삭제 모달 열기
    openDeleteModal(id) {
        this.currentDeleteId = id;
        document.getElementById('deleteModal').classList.remove('hidden');
    }

    // 삭제 모달 닫기
    closeDeleteModal() {
        document.getElementById('deleteModal').classList.add('hidden');
        this.currentDeleteId = null;
    }

    // 폼 제출 처리
    async handleSubmit(e) {
        e.preventDefault();
        
        const formData = {
            pc_name: document.getElementById('pcName').value.trim(),
            asset_number: document.getElementById('assetNumber').value.trim(),
            model: document.getElementById('model').value.trim(),
            serial_number: document.getElementById('serialNumber').value.trim(),
            purchase_date: document.getElementById('purchaseDate').value,
            department: document.getElementById('department').value.trim(),
            user_name: document.getElementById('userName').value.trim(),
            installation_location: document.getElementById('installationLocation').value.trim()
        };

        // 유효성 검사
        if (!this.validateForm(formData)) return;

        try {
            let response;
            if (this.currentEditId) {
                // 수정
                response = await fetch(`tables/laptops/${this.currentEditId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });
            } else {
                // 등록
                response = await fetch('tables/laptops', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });
            }

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || '저장에 실패했습니다.');
            }

            this.closeModal();
            this.loadLaptops();
            this.showToast(this.currentEditId ? '수정이 완료되었습니다.' : '등록이 완료되었습니다.');
            
        } catch (error) {
            console.error('Error saving laptop:', error);
            this.showToast(error.message || '저장에 실패했습니다.', 'error');
        }
    }

    // 삭제 확인
    async confirmDelete() {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            this.closeDeleteModal();
            return;
        }
        
        if (!this.currentDeleteId) return;

        try {
            const response = await fetch(`tables/laptops/${this.currentDeleteId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('삭제에 실패했습니다.');
            }

            this.closeDeleteModal();
            this.loadLaptops();
            this.showToast('삭제가 완료되었습니다.');
            
        } catch (error) {
            console.error('Error deleting laptop:', error);
            this.showToast('삭제에 실패했습니다.', 'error');
        }
    }

    // 폼 유효성 검사
    validateForm(data) {
        if (!data.pc_name) {
            this.showToast('PC 이름을 입력해주세요.', 'error');
            document.getElementById('pcName').focus();
            return false;
        }
        
        if (!data.asset_number) {
            this.showToast('자산번호를 입력해주세요.', 'error');
            document.getElementById('assetNumber').focus();
            return false;
        }
        
        if (!data.model) {
            this.showToast('모델을 입력해주세요.', 'error');
            document.getElementById('model').focus();
            return false;
        }
        
        if (!data.serial_number) {
            this.showToast('시리얼번호를 입력해주세요.', 'error');
            document.getElementById('serialNumber').focus();
            return false;
        }
        
        if (!data.purchase_date) {
            this.showToast('취득날짜를 입력해주세요.', 'error');
            document.getElementById('purchaseDate').focus();
            return false;
        }
        
        if (!data.department) {
            this.showToast('부서를 입력해주세요.', 'error');
            document.getElementById('department').focus();
            return false;
        }
        
        if (!data.user_name) {
            this.showToast('사용자 이름을 입력해주세요.', 'error');
            document.getElementById('userName').focus();
            return false;
        }
        
        if (!data.installation_location) {
            this.showToast('설치 위치를 입력해주세요.', 'error');
            document.getElementById('installationLocation').focus();
            return false;
        }
        
        return true;
    }

    // 로딩 표시
    showLoading(show) {
        const loading = document.getElementById('loadingIndicator');
        const list = document.getElementById('laptopList');
        
        if (show) {
            loading.classList.remove('hidden');
            list.classList.add('hidden');
        } else {
            loading.classList.add('hidden');
            list.classList.remove('hidden');
        }
    }

    // 토스트 메시지 표시
    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        
        toastMessage.textContent = message;
        
        // 모든 배경색 클래스 제거
        toast.classList.remove('bg-green-600', 'bg-red-600', 'bg-yellow-600', 'bg-blue-600');
        
        // 타입에 따른 배경색 설정
        switch (type) {
            case 'error':
                toast.classList.add('bg-red-600');
                break;
            case 'warning':
                toast.classList.add('bg-yellow-600');
                break;
            case 'info':
                toast.classList.add('bg-blue-600');
                break;
            case 'success':
            default:
                toast.classList.add('bg-green-600');
                break;
        }
        
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // 총 개수 업데이트
    updateTotalCount() {
        document.getElementById('totalCount').textContent = `총 ${this.totalItems.toLocaleString()}개`;
    }

    // HTML 이스케이프
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 날짜 포맷팅 (표시용)
    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // 날짜 포맷팅 (입력용)
    formatDateForInput(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
    }

    // === 엑셀 업로드 관련 메서드들 ===

    // 일괄 업로드 모달 열기
    openBulkUploadModal() {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            return;
        }
        
        this.resetBulkUploadModal();
        document.getElementById('bulkUploadModal').classList.remove('hidden');
    }

    // 일괄 업로드 모달 닫기
    closeBulkUploadModal() {
        document.getElementById('bulkUploadModal').classList.add('hidden');
        this.resetBulkUploadModal();
    }

    // 모달 리셋
    resetBulkUploadModal() {
        document.getElementById('excelFileInput').value = '';
        document.getElementById('fileInfo').classList.add('hidden');
        document.getElementById('previewSection').classList.add('hidden');
        document.getElementById('errorSection').classList.add('hidden');
        document.getElementById('uploadBtn').disabled = true;
        document.getElementById('uploadBtnText').textContent = '업로드';
        this.excelData = [];
        this.validExcelData = [];
        this.excelErrors = [];
    }

    // 드래그앤드롭 설정
    setupDragAndDrop() {
        const dropZone = document.getElementById('dropZone');
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('border-blue-500', 'bg-blue-50');
        });
        
        dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dropZone.classList.remove('border-blue-500', 'bg-blue-50');
        });
        
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('border-blue-500', 'bg-blue-50');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.processFile(files[0]);
            }
        });
    }

    // 파일 선택 처리
    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    // 파일 처리
    processFile(file) {
        // 파일 타입 검사
        if (!file.name.match(/\.(xlsx|xls)$/i)) {
            this.showToast('엑셀 파일(.xlsx, .xls)만 업로드 가능합니다.', 'error');
            return;
        }

        // 파일 크기 검사 (10MB 제한)
        if (file.size > 10 * 1024 * 1024) {
            this.showToast('파일 크기는 10MB를 초과할 수 없습니다.', 'error');
            return;
        }

        // 파일 정보 표시
        this.displayFileInfo(file);

        // 파일 읽기
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                this.parseExcelFile(e.target.result);
            } catch (error) {
                console.error('Excel parsing error:', error);
                this.showToast('엑셀 파일을 읽는 중 오류가 발생했습니다.', 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    // 파일 정보 표시
    displayFileInfo(file) {
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileSize').textContent = this.formatFileSize(file.size);
        document.getElementById('fileInfo').classList.remove('hidden');
    }

    // 파일 크기 포맷팅
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // 엑셀 파일 파싱
    parseExcelFile(buffer) {
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // JSON으로 변환
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (jsonData.length < 2) {
            this.showToast('엑셀 파일에 데이터가 없거나 형식이 올바르지 않습니다.', 'error');
            return;
        }

        // 헤더 확인
        const headers = jsonData[0];
        const expectedHeaders = ['PC 이름', '자산번호', '모델', '시리얼번호', '취득날짜', '부서', '사용자', '설치 위치'];
        
        console.log('=== 헤더 검증 ===');
        console.log('Excel 파일 헤더:', headers);
        console.log('예상 헤더:', expectedHeaders);
        console.log('헤더 개수 - 실제:', headers.length, '예상:', expectedHeaders.length);
        
        // 각 헤더별 상세 비교
        headers.forEach((header, index) => {
            const expected = expectedHeaders[index];
            const match = header === expected;
            console.log(`헤더 ${index}: "${header}" === "${expected}" ? ${match}`);
        });
        
        if (!this.validateHeaders(headers, expectedHeaders)) {
            console.error('헤더 불일치:', {
                actual: headers,
                expected: expectedHeaders
            });
            this.showToast(`엑셀 파일의 헤더가 올바르지 않습니다.\n예상: ${expectedHeaders.join(', ')}\n실제: ${headers.join(', ')}\n\n템플릿을 다운로드하여 확인해주세요.`, 'error');
            return;
        }

        // 데이터 행들 처리
        const dataRows = jsonData.slice(1).filter(row => row.some(cell => cell !== undefined && cell !== ''));
        console.log('Excel 데이터 파싱 시작, 총 행수:', dataRows.length);
        console.log('헤더:', headers);
        console.log('첫 번째 데이터 행:', dataRows[0]);
        
        this.excelData = dataRows.map((row, index) => {
            // PC 이름 필드 특별 디버깅 (모든 행)
            const pcNameRaw = row[0];
            const pcNameCleaned = this.cleanCellValue(row[0]);
            
            console.log(`=== 행 ${index + 2} PC 이름 디버깅 ===`);
            console.log('row[0] 원본 값:', pcNameRaw, '타입:', typeof pcNameRaw);
            console.log('cleanCellValue 결과:', pcNameCleaned, '타입:', typeof pcNameCleaned, '길이:', pcNameCleaned?.length);
            console.log('전체 행 데이터:', row);
            console.log('비어있는가?:', !pcNameCleaned);
            
            const rowData = {
                rowNumber: index + 2, // 엑셀에서의 실제 행 번호 (헤더 포함)
                pc_name: pcNameCleaned,
                asset_number: this.cleanCellValue(row[1]),
                model: this.cleanCellValue(row[2]),
                serial_number: this.cleanCellValue(row[3]),
                purchase_date: this.parseExcelDate(row[4]),
                department: this.cleanCellValue(row[5]),
                user_name: this.cleanCellValue(row[6]),
                installation_location: this.cleanCellValue(row[7])
            };
            
            if (index === 0) {
                console.log('첫 번째 행 매핑 결과:', rowData);
                console.log('PC 이름 최종 값:', rowData.pc_name, '길이:', rowData.pc_name?.length);
            }
            
            return rowData;
        });

        // 데이터 유효성 검사
        this.validateExcelData();

        // 미리보기 표시
        this.displayPreview();
    }

    // 헤더 유효성 검사 (더 유연한 검사)
    validateHeaders(actual, expected) {
        if (actual.length < expected.length) return false;
        
        for (let i = 0; i < expected.length; i++) {
            const actualHeader = actual[i] ? actual[i].toString().trim() : '';
            const expectedHeader = expected[i];
            
            if (actualHeader !== expectedHeader) {
                console.log(`헤더 불일치 [${i}]: '${actualHeader}' !== '${expectedHeader}'`);
                return false;
            }
        }
        
        return true;
    }

    // 셀 값 정리
    cleanCellValue(value) {
        if (value === undefined || value === null || value === '') return '';
        return value.toString().trim();
    }

    // 엑셀 날짜 파싱
    parseExcelDate(value) {
        if (!value) return '';
        
        // 엑셀의 시리얼 날짜인 경우
        if (typeof value === 'number') {
            const date = XLSX.SSF.parse_date_code(value);
            return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
        }
        
        // 문자열인 경우
        if (typeof value === 'string') {
            // 다양한 날짜 형식 처리
            const dateStr = value.replace(/[^0-9.-]/g, '');
            const date = new Date(dateStr);
            
            if (!isNaN(date.getTime())) {
                return date.toISOString().split('T')[0];
            }
        }
        
        return '';
    }

    // 엑셀 데이터 유효성 검사
    validateExcelData() {
        this.validExcelData = [];
        this.excelErrors = [];

        this.excelData.forEach((row, index) => {
            const errors = [];

            // 필수 필드 검사
            if (!row.pc_name) {
                console.log(`❌ 행 ${row.rowNumber}: PC 이름이 비어있음, 원본값:`, row.pc_name, '타입:', typeof row.pc_name);
                errors.push('🔴 PC 이름이 필수입니다 (A열에 입력하세요)');
            } else {
                console.log(`✅ 행 ${row.rowNumber}: PC 이름 정상 - "${row.pc_name}"`);
            }
            if (!row.asset_number) errors.push('자산번호가 없습니다');
            if (!row.model) errors.push('모델이 없습니다');
            if (!row.serial_number) errors.push('시리얼번호가 없습니다');
            if (!row.purchase_date) errors.push('취득날짜가 없습니다');
            if (!row.department) errors.push('부서가 없습니다');
            if (!row.user_name) errors.push('사용자명이 없습니다');
            if (!row.installation_location) {
                console.log(`행 ${row.rowNumber}: 설치 위치가 비어있음, 값:`, row.installation_location);
                errors.push('설치 위치가 없습니다');
            }

            // 날짜 형식 검사
            if (row.purchase_date && !this.isValidDate(row.purchase_date)) {
                errors.push('취득날짜 형식이 올바르지 않습니다');
            }

            if (errors.length > 0) {
                this.excelErrors.push({
                    row: row.rowNumber,
                    errors: errors
                });
            } else {
                this.validExcelData.push(row);
            }
        });
    }

    // 날짜 유효성 검사
    isValidDate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date.getTime());
    }

    // 미리보기 표시
    displayPreview() {
        console.log('=== 미리보기 표시 시작 ===');
        console.log('총 엑셀 데이터:', this.excelData.length);
        console.log('유효 데이터:', this.validExcelData.length);
        console.log('오류 데이터:', this.excelErrors.length);
        
        if (this.excelData.length > 0) {
            console.log('첫 번째 엑셀 데이터:', this.excelData[0]);
        }
        
        const previewSection = document.getElementById('previewSection');
        const errorSection = document.getElementById('errorSection');
        const uploadBtn = document.getElementById('uploadBtn');
        
        // 미리보기 테이블 생성
        this.renderPreviewTable();
        previewSection.classList.remove('hidden');
        
        // 오류 표시
        if (this.excelErrors.length > 0) {
            this.renderErrors();
            errorSection.classList.remove('hidden');
        } else {
            errorSection.classList.add('hidden');
        }
        
        // 업로드 버튼 활성화/비활성화
        if (this.validExcelData.length > 0) {
            uploadBtn.disabled = false;
            document.getElementById('uploadBtnText').textContent = 
                `${this.validExcelData.length}개 항목 업로드`;
        } else {
            uploadBtn.disabled = true;
            document.getElementById('uploadBtnText').textContent = '업로드';
        }
        
        // 개수 표시
        document.getElementById('previewCount').textContent = 
            `총 ${this.excelData.length}개 중 ${this.validExcelData.length}개 유효`;
    }

    // 미리보기 테이블 렌더링
    renderPreviewTable() {
        const tbody = document.getElementById('previewTableBody');
        const displayData = this.excelData.slice(0, 20); // 최대 20개만 미리보기
        
        tbody.innerHTML = displayData.map(row => {
            const isValid = this.validExcelData.some(valid => valid.rowNumber === row.rowNumber);
            const rowClass = isValid ? 'bg-white' : 'bg-red-50';
            const statusIcon = isValid ? 
                '<i class="fas fa-check-circle text-green-600"></i>' : 
                '<i class="fas fa-exclamation-triangle text-red-600"></i>';
            
            // PC 이름 디버깅
            console.log(`미리보기 행 ${row.rowNumber} PC 이름:`, {
                raw: row.pc_name,
                type: typeof row.pc_name,
                escaped: this.escapeHtml(row.pc_name),
                isEmpty: !row.pc_name
            });
            
            return `
                <tr class="${rowClass}">
                    <td class="px-4 py-2 border-b text-sm">${row.pc_name ? this.escapeHtml(row.pc_name) : '<span class="text-red-500 font-bold">PC 이름 없음</span>'}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.asset_number)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.model)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.serial_number)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.purchase_date)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.department)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.user_name)}</td>
                    <td class="px-4 py-2 border-b text-sm">${this.escapeHtml(row.installation_location) || '<span class="text-red-500">비어있음</span>'}</td>
                    <td class="px-4 py-2 border-b text-sm">${statusIcon}</td>
                </tr>
            `;
        }).join('');
        
        if (this.excelData.length > 20) {
            tbody.innerHTML += `
                <tr>
                    <td colspan="9" class="px-4 py-2 border-b text-sm text-center text-gray-500">
                        ... 외 ${this.excelData.length - 20}개 항목
                    </td>
                </tr>
            `;
        }
    }

    // 오류 목록 렌더링
    renderErrors() {
        const errorList = document.getElementById('errorList');
        errorList.innerHTML = this.excelErrors.map(error => 
            `<li>행 ${error.row}: ${error.errors.join(', ')}</li>`
        ).join('');
    }

    // 일괄 업로드 처리
    async processBulkUpload() {
        if (this.validExcelData.length === 0) {
            this.showToast('업로드할 유효한 데이터가 없습니다.', 'error');
            return;
        }

        const uploadBtn = document.getElementById('uploadBtn');
        const originalText = document.getElementById('uploadBtnText').textContent;
        
        try {
            uploadBtn.disabled = true;
            document.getElementById('uploadBtnText').textContent = '업로드 중...';

            let successCount = 0;
            let errorCount = 0;

            // 순차적으로 업로드 (API 부하 방지)
            for (const item of this.validExcelData) {
                try {
                    const uploadData = {
                        pc_name: item.pc_name,
                        asset_number: item.asset_number,
                        model: item.model,
                        serial_number: item.serial_number,
                        purchase_date: item.purchase_date,
                        department: item.department,
                        user_name: item.user_name,
                        installation_location: item.installation_location
                    };
                    
                    console.log(`업로드할 데이터 (행 ${item.rowNumber}):`, uploadData);
                    
                    const response = await fetch('tables/laptops', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(uploadData)
                    });

                    if (response.ok) {
                        successCount++;
                    } else {
                        errorCount++;
                        console.error(`Failed to upload row ${item.rowNumber}:`, await response.text());
                    }
                } catch (error) {
                    errorCount++;
                    console.error(`Error uploading row ${item.rowNumber}:`, error);
                }

                // 진행률 업데이트
                const progress = successCount + errorCount;
                document.getElementById('uploadBtnText').textContent = 
                    `업로드 중... ${progress}/${this.validExcelData.length}`;
            }

            // 결과 메시지
            if (errorCount === 0) {
                this.showToast(`${successCount}개 항목이 성공적으로 등록되었습니다.`);
            } else {
                this.showToast(`${successCount}개 성공, ${errorCount}개 실패`, 'error');
            }

            // 모달 닫기 및 목록 새로고침
            this.closeBulkUploadModal();
            this.loadLaptops();

        } catch (error) {
            console.error('Bulk upload error:', error);
            this.showToast('일괄 업로드 중 오류가 발생했습니다.', 'error');
        } finally {
            uploadBtn.disabled = false;
            document.getElementById('uploadBtnText').textContent = originalText;
        }
    }

    // 엑셀 템플릿 다운로드
    downloadTemplate() {
        // 템플릿 데이터 생성
        const templateData = [
            ['PC 이름', '자산번호', '모델', '시리얼번호', '취득날짜', '부서', '사용자', '설치 위치'],
            ['DEV-LAPTOP-01', 'NB-2024-001', 'ThinkPad X1 Carbon Gen 11', 'ABC123456789', '2024-01-15', '개발팀', '김철수', '3층 개발실'],
            ['MKT-LAPTOP-01', 'NB-2024-002', 'MacBook Pro 14-inch M3', 'DEF987654321', '2024-02-20', '마케팅팀', '이영희', '2층 마케팅실'],
            ['HR-LAPTOP-01', 'NB-2024-003', 'Dell XPS 13 Plus', 'GHI456123789', '2024-03-10', '인사팀', '박민수', '1층 인사실']
        ];

        // 워크북 생성
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(templateData);
        
        // 헤더 스타일 설정
        const range = XLSX.utils.decode_range(ws['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const address = XLSX.utils.encode_cell({ r: 0, c: C });
            if (!ws[address]) continue;
            ws[address].s = {
                font: { bold: true },
                fill: { fgColor: { rgb: "EEEEEE" } }
            };
        }

        // 컬럼 너비 설정
        ws['!cols'] = [
            { width: 15 }, // PC 이름
            { width: 15 }, // 자산번호
            { width: 25 }, // 모델
            { width: 15 }, // 시리얼번호
            { width: 12 }, // 취득날짜
            { width: 12 }, // 부서
            { width: 12 }, // 사용자
            { width: 15 }  // 설치 위치
        ];

        XLSX.utils.book_append_sheet(wb, ws, '노트북자산목록');

        // 파일 다운로드
        const fileName = `노트북자산관리_템플릿_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);
        
        this.showToast('템플릿 파일이 다운로드되었습니다.');
    }

    // === 자산번호 조회 관련 메서드들 ===

    // 자산번호 조회 모달 열기
    async openAssetSearchModal() {
        try {
            console.log('자산번호 조회 모달 열기 시작');
            
            const modal = document.getElementById('assetSearchModal');
            console.log('모달 요소:', modal);
            
            if (!modal) {
                console.error('자산번호 조회 모달을 찾을 수 없습니다');
                this.showToast('모달을 열 수 없습니다.', 'error');
                return;
            }
            
            modal.classList.remove('hidden');
            console.log('모달 표시됨');
            
            this.resetAssetSearch();
            console.log('검색 상태 리셋 완료');
            
            this.setupAssetSearchFilters();
            console.log('필터 설정 완료');
            
            await this.loadAllAssets();
            console.log('자산 로드 완료');
            
        } catch (error) {
            console.error('자산번호 조회 모달 열기 오류:', error);
            this.showToast('모달을 여는 중 오류가 발생했습니다.', 'error');
        }
    }

    // 자산번호 조회 필터 설정
    setupAssetSearchFilters() {
        // 기존 이벤트 리스너 제거 방지를 위해 새로운 방식 사용
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            // 기존 이벤트 리스너가 있다면 제거
            btn.removeEventListener('click', this.filterClickHandler);
        });
        
        // 새로운 이벤트 리스너 추가
        this.filterClickHandler = (e) => {
            // 모든 버튼에서 active 클래스 제거
            filterBtns.forEach(b => b.classList.remove('active'));
            // 클릭된 버튼에 active 클래스 추가
            e.target.classList.add('active');
            
            const filter = e.target.getAttribute('data-filter');
            this.handleFilterChange(filter);
        };
        
        filterBtns.forEach(btn => {
            btn.addEventListener('click', this.filterClickHandler);
        });
    }

    // 필터 변경 처리
    handleFilterChange(filter) {
        const departmentFilter = document.getElementById('departmentFilter');
        
        if (filter === 'all') {
            departmentFilter.classList.add('hidden');
            this.renderAssetSearchResults();
        } else if (filter === 'department') {
            departmentFilter.classList.remove('hidden');
            this.renderDepartmentFilter();
        }
    }

    // 자산번호 조회 모달 닫기
    closeAssetSearchModal() {
        document.getElementById('assetSearchModal').classList.add('hidden');
        this.resetAssetSearch();
    }

    // 자산번호 조회 리셋
    resetAssetSearch() {
        try {
            console.log('자산 조회 리셋 시작');
            
            const searchInput = document.getElementById('assetSearchInput');
            if (searchInput) searchInput.value = '';
            
            const resultsContainer = document.getElementById('assetSearchResults');
            if (resultsContainer) resultsContainer.classList.add('hidden');
            
            const emptyState = document.getElementById('assetSearchEmpty');
            if (emptyState) emptyState.classList.remove('hidden');
            
            const departmentFilter = document.getElementById('departmentFilter');
            if (departmentFilter) departmentFilter.classList.add('hidden');
            
            // 필터 버튼 초기화
            const filterBtns = document.querySelectorAll('.filter-btn');
            filterBtns.forEach(btn => btn.classList.remove('active'));
            
            const allFilterBtn = document.querySelector('.filter-btn[data-filter="all"]');
            if (allFilterBtn) allFilterBtn.classList.add('active');
            
            this.assetSearchData = [];
            this.filteredAssetData = [];
            this.assetSearchQuery = '';
            
            console.log('자산 조회 리셋 완료');
        } catch (error) {
            console.error('자산 조회 리셋 오류:', error);
        }
    }

    // 모든 자산 로드
    async loadAllAssets() {
        try {
            console.log('자산 로드 시작...');
            this.showAssetSearchLoading(true);
            
            // 모든 데이터를 한 번에 가져오기 위해 큰 limit 설정
            const url = 'tables/laptops?page=1&limit=1000';
            console.log('API 호출 URL:', url);
            
            const response = await fetch(url);
            console.log('API 응답 상태:', response.status, response.statusText);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('API 오류 응답:', errorText);
                throw new Error(`API 호출 실패: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('받은 데이터 구조:', {
                total: data.total,
                page: data.page,
                limit: data.limit,
                dataLength: data.data ? data.data.length : 0,
                sampleData: data.data ? data.data.slice(0, 2) : null
            });
            
            this.assetSearchData = data.data || [];
            this.filteredAssetData = [...this.assetSearchData];
            
            console.log('로드된 자산 개수:', this.assetSearchData.length);
            
            if (this.assetSearchData.length > 0) {
                console.log('첫 번째 자산 데이터:', this.assetSearchData[0]);
            }
            
            this.updateAssetSearchCounts();
            this.renderAssetSearchResults();
            
        } catch (error) {
            console.error('자산 로드 오류:', error);
            this.showToast(`자산 데이터 로드 실패: ${error.message}`, 'error');
            
            // 오류시 빈 상태 표시
            const resultsContainer = document.getElementById('assetSearchResults');
            const emptyState = document.getElementById('assetSearchEmpty');
            
            if (resultsContainer) resultsContainer.classList.add('hidden');
            if (emptyState) emptyState.classList.remove('hidden');
        } finally {
            this.showAssetSearchLoading(false);
        }
    }

    // 자산번호 조회 검색 처리
    handleAssetSearch(e) {
        this.assetSearchQuery = e.target.value.trim().toLowerCase();
        
        // 디바운싱
        clearTimeout(this.assetSearchTimeout);
        this.assetSearchTimeout = setTimeout(() => {
            this.filterAssetSearchResults();
        }, 300);
    }

    // 자산번호 조회 검색 필터링
    filterAssetSearchResults() {
        if (!this.assetSearchQuery) {
            this.filteredAssetData = [...this.assetSearchData];
        } else {
            this.filteredAssetData = this.assetSearchData.filter(laptop => 
                (laptop.pc_name && laptop.pc_name.toLowerCase().includes(this.assetSearchQuery)) ||
                laptop.asset_number.toLowerCase().includes(this.assetSearchQuery) ||
                laptop.model.toLowerCase().includes(this.assetSearchQuery) ||
                laptop.serial_number.toLowerCase().includes(this.assetSearchQuery) ||
                (laptop.department && laptop.department.toLowerCase().includes(this.assetSearchQuery)) ||
                laptop.user_name.toLowerCase().includes(this.assetSearchQuery) ||
                (laptop.installation_location && laptop.installation_location.toLowerCase().includes(this.assetSearchQuery))
            );
        }
        
        this.updateAssetSearchCounts();
        this.renderAssetSearchResults();
    }

    // 자산번호 조회 결과 렌더링
    renderAssetSearchResults() {
        console.log('결과 렌더링 시작, 데이터 개수:', this.filteredAssetData.length);
        
        const tbody = document.getElementById('assetSearchTableBody');
        const resultsContainer = document.getElementById('assetSearchResults');
        const emptyState = document.getElementById('assetSearchEmpty');
        
        if (!tbody || !resultsContainer || !emptyState) {
            console.error('필수 DOM 요소를 찾을 수 없음:', { tbody, resultsContainer, emptyState });
            return;
        }
        
        if (this.filteredAssetData.length === 0) {
            console.log('데이터가 없음, 빈 상태 표시');
            resultsContainer.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }
        
        console.log('데이터 있음, 결과 테이블 표시');
        emptyState.classList.add('hidden');
        resultsContainer.classList.remove('hidden');
        
        tbody.innerHTML = this.filteredAssetData.map(laptop => {
            const normalizedLaptop = this.migrateLaptopData(laptop);
            const formattedDate = this.formatDate(normalizedLaptop.purchase_date);
            
            return `
                <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3 text-sm font-medium text-gray-900">${this.escapeHtml(normalizedLaptop.pc_name)}</td>
                    <td class="px-4 py-3 text-sm font-mono font-medium text-gray-900">${this.escapeHtml(normalizedLaptop.asset_number)}</td>
                    <td class="px-4 py-3 text-sm text-gray-900">${this.escapeHtml(normalizedLaptop.model)}</td>
                    <td class="px-4 py-3 text-sm font-mono text-gray-600">${this.escapeHtml(normalizedLaptop.serial_number)}</td>
                    <td class="px-4 py-3 text-sm text-gray-600">${formattedDate}</td>
                    <td class="px-4 py-3 text-sm text-gray-900">
                        <span class="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                            ${this.escapeHtml(normalizedLaptop.department || '미지정')}
                        </span>
                    </td>
                    <td class="px-4 py-3 text-sm font-medium text-gray-900">${this.escapeHtml(normalizedLaptop.user_name)}</td>
                    <td class="px-4 py-3 text-sm text-gray-600">${this.escapeHtml(normalizedLaptop.installation_location)}</td>
                    <td class="px-4 py-3 text-sm">
                        <div class="flex space-x-2">
                            ${window.laptopManager && window.laptopManager.adminManager && window.laptopManager.adminManager.hasPermission() ? 
                                `<button onclick="laptopManager.editFromSearch('${normalizedLaptop.id}')" 
                                        class="text-blue-600 hover:text-blue-900" title="수정">
                                    <i class="fas fa-edit"></i>
                                </button>` : ''}
                            <button onclick="laptopManager.copyAssetNumber('${normalizedLaptop.asset_number}')" 
                                    class="text-green-600 hover:text-green-900" title="자산번호 복사">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // 자산번호 조회 개수 업데이트
    updateAssetSearchCounts() {
        const allCountEl = document.getElementById('allCount');
        const searchResultsCountEl = document.getElementById('searchResultsCount');
        
        console.log('개수 업데이트:', {
            totalAssets: this.assetSearchData.length,
            filteredAssets: this.filteredAssetData.length,
            allCountEl,
            searchResultsCountEl
        });
        
        if (allCountEl) {
            allCountEl.textContent = this.assetSearchData.length;
        }
        if (searchResultsCountEl) {
            searchResultsCountEl.textContent = `검색 결과: ${this.filteredAssetData.length.toLocaleString()}개`;
        }
    }

    // 자산번호 조회 로딩 표시
    showAssetSearchLoading(show) {
        const loading = document.getElementById('assetSearchLoading');
        const results = document.getElementById('assetSearchResults');
        const empty = document.getElementById('assetSearchEmpty');
        
        if (show) {
            loading.classList.remove('hidden');
            results.classList.add('hidden');
            empty.classList.add('hidden');
        } else {
            loading.classList.add('hidden');
        }
    }

    // 자산번호 조회 초기화
    clearAssetSearch() {
        document.getElementById('assetSearchInput').value = '';
        this.assetSearchQuery = '';
        this.filteredAssetData = [...this.assetSearchData];
        this.updateAssetSearchCounts();
        this.renderAssetSearchResults();
    }

    // 검색에서 수정하기
    editFromSearch(id) {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            return;
        }
        
        this.closeAssetSearchModal();
        this.openEditModal(id);
    }

    // 자산번호 복사
    copyAssetNumber(assetNumber) {
        navigator.clipboard.writeText(assetNumber).then(() => {
            this.showToast(`자산번호 "${assetNumber}"가 클립보드에 복사되었습니다.`);
        }).catch(() => {
            // 복사 실패시 대체 방법
            const textArea = document.createElement('textarea');
            textArea.value = assetNumber;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast(`자산번호 "${assetNumber}"가 클립보드에 복사되었습니다.`);
        });
    }

    // 자산 목록 엑셀로 내보내기
    exportAssetList() {
        if (this.filteredAssetData.length === 0) {
            this.showToast('내보낼 데이터가 없습니다.', 'error');
            return;
        }

        // 엑셀 데이터 준비
        const exportData = [
            ['자산번호', '노트북 모델', '시리얼번호', '취득날짜', '부서', '사용자명']
        ];

        this.filteredAssetData.forEach(laptop => {
            exportData.push([
                laptop.asset_number,
                laptop.model,
                laptop.serial_number,
                laptop.purchase_date,
                laptop.department || '미지정',
                laptop.user_name
            ]);
        });

        // 워크북 생성
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(exportData);
        
        // 헤더 스타일 설정
        const range = XLSX.utils.decode_range(ws['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const address = XLSX.utils.encode_cell({ r: 0, c: C });
            if (!ws[address]) continue;
            ws[address].s = {
                font: { bold: true },
                fill: { fgColor: { rgb: "EEEEEE" } }
            };
        }

        // 컬럼 너비 설정
        ws['!cols'] = [
            { width: 15 }, // PC 이름
            { width: 15 }, // 자산번호
            { width: 25 }, // 모델
            { width: 15 }, // 시리얼번호
            { width: 12 }, // 취득날짜
            { width: 12 }, // 부서
            { width: 12 }, // 사용자
            { width: 15 }  // 설치 위치
        ];

        XLSX.utils.book_append_sheet(wb, ws, '자산목록');

        // 파일 다운로드
        const searchSuffix = this.assetSearchQuery ? `_검색결과` : '';
        const fileName = `노트북자산목록${searchSuffix}_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);
        
        this.showToast(`${this.filteredAssetData.length}개 항목이 엑셀로 내보내졌습니다.`);
    }

    // 부서별 필터 렌더링
    renderDepartmentFilter() {
        // 부서별 그룹핑
        const deptStats = {};
        this.filteredAssetData.forEach(laptop => {
            const dept = laptop.department || '미지정';
            if (!deptStats[dept]) {
                deptStats[dept] = [];
            }
            deptStats[dept].push(laptop);
        });

        const departmentList = document.getElementById('departmentList');
        departmentList.innerHTML = Object.entries(deptStats)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([dept, laptops]) => `
                <div class="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                     onclick="laptopManager.filterByDepartment('${dept}')">
                    <div class="flex justify-between items-center">
                        <div>
                            <h5 class="font-medium text-gray-900">${this.escapeHtml(dept)}</h5>
                            <p class="text-sm text-gray-600">${laptops.length}개 자산</p>
                        </div>
                        <div class="text-right">
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                ${laptops.length}
                            </span>
                        </div>
                    </div>
                    <div class="mt-2 text-xs text-gray-500">
                        클릭하여 ${dept} 자산만 보기
                    </div>
                </div>
            `).join('');
    }

    // 부서별 필터링
    filterByDepartment(department) {
        // 검색창에 부서명 입력
        document.getElementById('assetSearchInput').value = department;
        this.assetSearchQuery = department.toLowerCase();
        
        // 전체 탭으로 전환
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');
        
        // 부서 필터 숨기기
        document.getElementById('departmentFilter').classList.add('hidden');
        
        // 필터링 실행
        this.filterAssetSearchResults();
    }

    // === 데이터 초기화 관련 메서드들 ===

    // 데이터 초기화 확인 모달 열기
    openResetConfirmModal() {
        // 관리자 권한 확인
        if (!this.adminManager.requirePermission()) {
            return;
        }
        
        // 폼 초기화
        document.getElementById('confirmReset').checked = false;
        document.getElementById('resetPassword').value = '';
        this.updateResetButtonState();
        
        document.getElementById('resetConfirmModal').classList.remove('hidden');
        document.getElementById('resetPassword').focus();
    }

    // 데이터 초기화 확인 모달 닫기
    closeResetConfirmModal() {
        document.getElementById('resetConfirmModal').classList.add('hidden');
        this.resetProgressUI();
    }

    // 초기화 버튼 상태 업데이트
    updateResetButtonState() {
        const confirmCheckbox = document.getElementById('confirmReset');
        const passwordInput = document.getElementById('resetPassword');
        const resetButton = document.getElementById('confirmResetBtn');
        
        const isChecked = confirmCheckbox.checked;
        const hasPassword = passwordInput.value.trim().length > 0;
        
        resetButton.disabled = !(isChecked && hasPassword);
    }

    // 데이터 초기화 실행
    async executeDataReset() {
        try {
            // 비밀번호 확인
            const enteredPassword = document.getElementById('resetPassword').value;
            if (enteredPassword !== this.adminManager.adminPassword) {
                this.showToast('관리자 비밀번호가 올바르지 않습니다.', 'error');
                return;
            }

            // 확인 체크박스 검증
            if (!document.getElementById('confirmReset').checked) {
                this.showToast('데이터 삭제 동의가 필요합니다.', 'error');
                return;
            }

            console.log('=== 데이터 초기화 시작 ===');
            
            // UI 준비
            this.prepareResetProgressUI();
            
            // 먼저 전체 데이터 개수 조회
            const allDataResponse = await fetch('tables/laptops?limit=1000');
            if (!allDataResponse.ok) {
                throw new Error('데이터 조회 실패');
            }
            
            const allData = await allDataResponse.json();
            const totalItems = allData.data.length;
            
            if (totalItems === 0) {
                this.showToast('삭제할 데이터가 없습니다.', 'info');
                this.closeResetConfirmModal();
                return;
            }
            
            // 진행률 초기화
            this.initializeResetProgress(totalItems);
            
            let deletedCount = 0;
            let failedCount = 0;
            const startTime = Date.now();
            
            // 각 항목을 개별적으로 삭제
            for (let i = 0; i < allData.data.length; i++) {
                const item = allData.data[i];
                
                try {
                    // 현재 처리 중인 항목 표시
                    this.updateCurrentItem(item);
                    
                    const deleteResponse = await fetch(`tables/laptops/${item.id}`, {
                        method: 'DELETE'
                    });
                    
                    if (deleteResponse.ok) {
                        deletedCount++;
                        console.log(`✅ 항목 삭제 성공: ${item.pc_name || item.asset_number} (${deletedCount}/${totalItems})`);
                    } else {
                        failedCount++;
                        console.error(`❌ 항목 삭제 실패: ${item.pc_name || item.asset_number}`);
                    }
                    
                } catch (error) {
                    failedCount++;
                    console.error(`❌ 항목 삭제 오류: ${item.pc_name || item.asset_number}`, error);
                }
                
                // 진행률 업데이트
                this.updateResetProgress(i + 1, totalItems, deletedCount, failedCount, startTime);
                
                // UI 업데이트를 위한 짧은 지연
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            
            // 완료 처리
            await this.completeDataReset(deletedCount, failedCount);
            
        } catch (error) {
            console.error('데이터 초기화 오류:', error);
            this.showToast('데이터 초기화 중 오류가 발생했습니다.', 'error');
            this.resetProgressUI();
        }
    }

    // 진행률 UI 준비
    prepareResetProgressUI() {
        // 버튼 비활성화 및 텍스트 변경
        const resetButton = document.getElementById('confirmResetBtn');
        const cancelButton = document.getElementById('cancelResetBtn');
        
        resetButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>초기화 중...';
        resetButton.disabled = true;
        cancelButton.disabled = true;
        
        // 진행률 섹션 표시
        document.getElementById('resetProgressSection').classList.remove('hidden');
    }

    // 진행률 초기화
    initializeResetProgress(totalItems) {
        document.getElementById('totalItemsCount').textContent = totalItems.toLocaleString();
        document.getElementById('deletedItemsCount').textContent = '0';
        document.getElementById('failedItemsCount').textContent = '0';
        document.getElementById('resetProgressPercent').textContent = '0%';
        document.getElementById('resetProgressBar').style.width = '0%';
        document.getElementById('currentItemDisplay').textContent = '초기화 준비 완료';
        document.getElementById('estimatedTime').textContent = '계산 중...';
    }

    // 현재 처리 중인 항목 표시
    updateCurrentItem(item) {
        const pcName = item.pc_name || item.asset_number || 'Unknown';
        const model = item.model || '';
        const displayText = `${pcName} (${model})`;
        
        document.getElementById('currentItemDisplay').textContent = displayText;
    }

    // 진행률 업데이트
    updateResetProgress(processed, total, deleted, failed, startTime) {
        const percentage = Math.round((processed / total) * 100);
        const elapsedTime = Date.now() - startTime;
        const avgTimePerItem = elapsedTime / processed;
        const remainingItems = total - processed;
        const estimatedRemainingTime = avgTimePerItem * remainingItems;
        
        // 진행률 바 및 퍼센트 업데이트
        document.getElementById('resetProgressPercent').textContent = `${percentage}%`;
        document.getElementById('resetProgressBar').style.width = `${percentage}%`;
        
        // 카운터 업데이트
        document.getElementById('deletedItemsCount').textContent = deleted.toLocaleString();
        document.getElementById('failedItemsCount').textContent = failed.toLocaleString();
        
        // 예상 시간 계산 및 표시
        if (processed > 0 && remainingItems > 0) {
            const remainingSeconds = Math.ceil(estimatedRemainingTime / 1000);
            const minutes = Math.floor(remainingSeconds / 60);
            const seconds = remainingSeconds % 60;
            
            if (minutes > 0) {
                document.getElementById('estimatedTime').textContent = `약 ${minutes}분 ${seconds}초`;
            } else {
                document.getElementById('estimatedTime').textContent = `약 ${seconds}초`;
            }
        } else if (remainingItems === 0) {
            document.getElementById('estimatedTime').textContent = '완료!';
        }
        
        // 진행률 바 색상 변경 (완료에 가까워질수록 녹색으로)
        const progressBar = document.getElementById('resetProgressBar');
        if (percentage >= 90) {
            progressBar.classList.remove('bg-blue-600');
            progressBar.classList.add('bg-green-600');
        } else if (percentage >= 70) {
            progressBar.classList.remove('bg-blue-600');
            progressBar.classList.add('bg-yellow-600');
        }
    }

    // 초기화 완료 처리
    async completeDataReset(deletedCount, failedCount) {
        const totalProcessed = deletedCount + failedCount;
        
        // 완료 표시
        document.getElementById('currentItemDisplay').textContent = '데이터 초기화 완료!';
        document.getElementById('resetProgressPercent').textContent = '100%';
        document.getElementById('resetProgressBar').style.width = '100%';
        document.getElementById('estimatedTime').textContent = '완료';
        
        // 완료 사운드 효과 (선택적)
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch (e) {
            // 사운드 재생 실패는 무시
        }
        
        // 2초 후 결과 표시 및 모달 닫기
        setTimeout(() => {
            const successMessage = failedCount === 0 
                ? `데이터 초기화가 완료되었습니다. (${deletedCount.toLocaleString()}개 항목 삭제)`
                : `데이터 초기화가 완료되었습니다. (성공: ${deletedCount.toLocaleString()}개, 실패: ${failedCount.toLocaleString()}개)`;
            
            this.showToast(successMessage, failedCount === 0 ? 'success' : 'warning');
            this.closeResetConfirmModal();
            this.loadLaptops();
        }, 2000);
    }

    // 진행률 UI 리셋
    resetProgressUI() {
        document.getElementById('resetProgressSection').classList.add('hidden');
        
        const resetButton = document.getElementById('confirmResetBtn');
        const cancelButton = document.getElementById('cancelResetBtn');
        
        resetButton.innerHTML = '<i class="fas fa-trash-alt mr-2"></i>데이터 초기화';
        resetButton.disabled = false;
        cancelButton.disabled = false;
    }
}

// 전역 변수로 인스턴스 생성
let laptopManager;

// DOM 로드 완료 후 초기화
document.addEventListener('DOMContentLoaded', function() {
    laptopManager = new LaptopManager();
    // AdminManager에서 접근할 수 있도록 window 객체에 할당
    window.laptopManager = laptopManager;
});

// 전역 함수들 (HTML에서 호출용)
function openAddModal() {
    laptopManager.openAddModal();
}