const vi = {
  common: {
    loading: 'Đang tải...',
    refresh: 'Làm mới',
    search: 'Tìm kiếm',
    reset: 'Đặt lại',
    create: 'Tạo mới',
    edit: 'Sửa',
    delete: 'Xóa',
    actions: 'Thao tác',
    status: 'Trạng thái',
    save: 'Lưu',
    cancel: 'Hủy',
    close: 'Đóng',
    back: 'Quay lại',
    home: 'Trang chủ',
    logout: 'Đăng xuất',
    noData: 'Không có dữ liệu',
    noModules: 'Không có chức năng khả dụng',
    previous: 'Trước',
    next: 'Sau',
    yes: 'Có',
    no: 'Không',
    exportExcel: 'Xuất Excel',
    exportPdf: 'Xuất PDF',
    somethingWentWrong: 'Đã xảy ra lỗi',
    systemError: 'Lỗi hệ thống, vui lòng thử lại',
    accessDenied: 'Truy cập bị từ chối'
  },
  layout: {
    appName: 'Quản lý tài xế',
    operationsConsole: 'Bảng điều khiển vận hành',
    signedIn: 'Đã đăng nhập'
  },
  menu: {
    myPortal: 'Cổng thông tin của tôi',
    dashboard: 'Tổng quan',
    reports: 'Báo cáo',
    drivers: 'Tài xế',
    payrollPeriods: 'Kỳ lương',
    attendance: 'Chấm công',
    schedule: 'Lịch làm việc',
    violations: 'Vi phạm',
    trainingCourses: 'Khóa đào tạo',
    trainingResults: 'Kết quả đào tạo',
    driverEvaluations: 'Đánh giá tài xế',
    leaveRequests: 'Đơn nghỉ phép',
    profileUpdateRequests: 'Yêu cầu cập nhật hồ sơ',
    noModules: 'Không có chức năng khả dụng'
  },
  auth: {
    loginTitle: 'Đăng nhập',
    subtitle: 'Đăng nhập để tiếp tục',
    username: 'Tên đăng nhập',
    password: 'Mật khẩu',
    login: 'Đăng nhập',
    loggingIn: 'Đang đăng nhập...',
    sessionExpired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    invalidCredentials: 'Tên đăng nhập hoặc mật khẩu không đúng.',
    loginFailed: 'Không thể đăng nhập.'
  },
  forbidden: {
    title: 'Truy cập bị từ chối',
    message: 'Bạn không có quyền truy cập trang này.',
    goHome: 'Về trang chủ',
    logout: 'Đăng xuất'
  },
  language: {
    english: 'English',
    vietnamese: 'Tiếng Việt',
    selectLanguage: 'Chọn ngôn ngữ',
    shortEn: 'EN',
    shortVi: 'VI'
  },
  status: {
    active: 'Đang hoạt động',
    inactive: 'Không hoạt động',
    locked: 'Đã khóa',
    probation: 'Thử việc',
    suspended: 'Tạm ngưng',
    terminated: 'Đã nghỉ việc',
    scheduled: 'Đã lên lịch',
    inProgress: 'Đang thực hiện',
    ongoing: 'Đang diễn ra',
    completed: 'Đã hoàn thành',
    pending: 'Đang chờ',
    approved: 'Đã duyệt',
    rejected: 'Bị từ chối',
    cancelled: 'Đã hủy',
    paid: 'Đã thanh toán',
    draft: 'Bản nháp',
    present: 'Có mặt',
    absent: 'Vắng mặt',
    leave: 'Nghỉ phép',
    holiday: 'Ngày lễ',
    halfDay: 'Nửa ngày',
    pass: 'Đạt',
    fail: 'Không đạt',
    open: 'Đang mở',
    resolved: 'Đã xử lý',
    appealed: 'Đã khiếu nại',
    dismissed: 'Đã hủy bỏ',
    light: 'Nhẹ',
    medium: 'Trung bình',
    severe: 'Nghiêm trọng',
    processing: 'Đang xử lý',
    closed: 'Đã đóng',
    expired: 'Hết hạn'
  },
  licenseStatuses: {
    valid: 'Còn hiệu lực',
    expired: 'Hết hạn',
    revoked: 'Đã thu hồi'
  },
  healthResults: {
    pass: 'Đạt',
    fail: 'Không đạt',
    recheck: 'Cần khám lại'
  },
  contractTypes: {
    probation: 'Thử việc',
    definite: 'Có thời hạn',
    indefinite: 'Không xác định thời hạn'
  },
  leaveTypes: {
    annual: 'Nghỉ phép năm',
    sick: 'Nghỉ ốm',
    personal: 'Nghỉ việc riêng',
    maternity: 'Nghỉ thai sản',
    unpaid: 'Nghỉ không lương'
  },
  assignmentTypes: {
    shift: 'Ca làm',
    standby: 'Trực chờ',
    training: 'Đào tạo',
    admin: 'Hành chính',
    other: 'Khác'
  },
  gender: {
    male: 'Nam',
    female: 'Nữ',
    other: 'Khác'
  },
  drivers: {
    title: 'Tài xế',
    addDriver: 'Thêm tài xế',
    updateDriver: 'Cập nhật tài xế',
    searchPlaceholder: 'Tìm theo mã, tên, số điện thoại...',
    filters: { all: 'Tất cả' },
    columns: {
      code: 'Mã', fullName: 'Họ tên', phone: 'Điện thoại', status: 'Trạng thái',
      account: 'Tài khoản', hireDate: 'Ngày vào làm', detail: 'Chi tiết', actions: 'Thao tác'
    },
    actions: { view: 'Xem', edit: 'Sửa', link: 'Liên kết', delete: 'Xóa' },
    form: {
      driverCode: 'Mã tài xế', fullName: 'Họ tên', dateOfBirth: 'Ngày sinh',
      gender: 'Giới tính', citizenId: 'Căn cước công dân', phone: 'Điện thoại', email: 'Email',
      address: 'Địa chỉ', emergencyContact: 'Người liên hệ khẩn cấp',
      emergencyPhone: 'Số điện thoại khẩn cấp', hireDate: 'Ngày vào làm',
      terminationDate: 'Ngày nghỉ việc', status: 'Trạng thái', linkedUserId: 'Mã tài khoản liên kết'
    },
    confirmDelete: 'Xóa tài xế {name}?',
    prompts: { linkUser: 'Nhập mã tài khoản để liên kết (để trống để hủy liên kết):' },
    success: {
      created: 'Đã tạo tài xế thành công.',
      updated: 'Đã cập nhật tài xế thành công.',
      deleted: 'Đã xóa tài xế thành công.',
      linked: 'Đã cập nhật liên kết tài khoản.'
    },
    errors: {
      invalidUserId: 'Mã tài khoản phải là số.',
      required: 'Bắt buộc',
      loadFailed: 'Không thể tải danh sách tài xế.',
      saveFailed: 'Không thể lưu tài xế.',
      deleteFailed: 'Không thể xóa tài xế.',
      linkFailed: 'Không thể cập nhật liên kết tài khoản.'
    },
    loading: 'Đang tải danh sách tài xế...',
    noData: 'Không tìm thấy tài xế',
    showing: 'Đang hiển thị: {count}'
  },
  attendance: {
    title: 'Bản ghi chấm công',
    home: 'Trang chủ',
    createRecord: 'Tạo chấm công',
    editRecord: 'Sửa chấm công',
    filters: {
      driver: 'Mã tài xế', status: 'Trạng thái', fromDate: 'Từ ngày',
      toDate: 'Đến ngày', allStatuses: 'Tất cả trạng thái'
    },
    columns: {
      id: 'ID', date: 'Ngày làm việc', driver: 'Mã tài xế', status: 'Trạng thái',
      checkIn: 'Giờ vào', checkOut: 'Giờ ra', totalHours: 'Tổng giờ',
      overtimeHours: 'Giờ tăng ca', tripCount: 'Số chuyến', source: 'Nguồn',
      note: 'Ghi chú', approvedBy: 'Người duyệt', actions: 'Thao tác'
    },
    form: {
      driver: 'Mã tài xế', workDate: 'Ngày làm việc', status: 'Trạng thái',
      checkInSource: 'Nguồn chấm công', checkIn: 'Giờ vào', checkOut: 'Giờ ra',
      totalHours: 'Tổng giờ', overtimeHours: 'Giờ tăng ca',
      tripCount: 'Số chuyến', approvedBy: 'Người duyệt', note: 'Ghi chú'
    },
    confirmDelete: 'Xóa bản ghi chấm công #{id}?',
    success: {
      created: 'Đã tạo bản ghi chấm công.',
      updated: 'Đã cập nhật bản ghi chấm công.',
      deleted: 'Đã xóa bản ghi chấm công.'
    },
    errors: {
      driverRequired: 'Vui lòng nhập mã tài xế.',
      workDateRequired: 'Vui lòng chọn ngày làm việc.',
      invalidStatus: 'Trạng thái không hợp lệ.',
      nonNegativeHours: 'Tổng giờ không được âm.',
      nonNegativeOvertime: 'Giờ tăng ca không được âm.',
      nonNegativeTrips: 'Số chuyến không được âm.',
      invalidApprover: 'Người duyệt phải là mã số dương.',
      loadFailed: 'Không thể tải dữ liệu chấm công.',
      saveFailed: 'Không thể lưu bản ghi chấm công.',
      deleteFailed: 'Không thể xóa bản ghi chấm công.'
    },
    loading: 'Đang tải dữ liệu chấm công...',
    noData: 'Không tìm thấy bản ghi chấm công',
    showing: 'Đang hiển thị: {count}'
  },
  trainingCourses: {
    title: 'Khóa đào tạo',
    home: 'Trang chủ',
    createCourse: 'Tạo khóa học',
    editCourse: 'Sửa khóa học',
    filters: {
      search: 'Tìm theo mã, tên, giảng viên',
      status: 'Trạng thái', mandatory: 'Bắt buộc',
      allStatuses: 'Tất cả trạng thái', allMandatory: 'Tất cả'
    },
    columns: {
      id: 'ID', code: 'Mã', name: 'Tên khóa học', instructor: 'Giảng viên',
      maxScore: 'Điểm tối đa', passScore: 'Điểm đạt', mandatory: 'Bắt buộc',
      startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', status: 'Trạng thái',
      createdAt: 'Ngày tạo', actions: 'Thao tác'
    },
    form: {
      courseCode: 'Mã khóa học', courseName: 'Tên khóa học', instructor: 'Giảng viên',
      status: 'Trạng thái', maxScore: 'Điểm tối đa', passScore: 'Điểm đạt',
      startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', isMandatory: 'Khóa học bắt buộc',
      description: 'Mô tả'
    },
    confirmDelete: 'Xóa khóa đào tạo {code}?',
    success: {
      created: 'Đã tạo khóa đào tạo.',
      updated: 'Đã cập nhật khóa đào tạo.',
      deleted: 'Đã xóa khóa đào tạo.'
    },
    errors: {
      courseCodeRequired: 'Vui lòng nhập mã khóa học.',
      courseNameRequired: 'Vui lòng nhập tên khóa học.',
      invalidMaxScore: 'Điểm tối đa phải lớn hơn 0.',
      invalidPassScore: 'Điểm đạt phải lớn hơn hoặc bằng 0.',
      passScoreTooHigh: 'Điểm đạt phải nhỏ hơn hoặc bằng điểm tối đa.',
      invalidDateRange: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      invalidStatus: 'Trạng thái không hợp lệ.',
      loadFailed: 'Không thể tải danh sách khóa đào tạo.',
      saveFailed: 'Không thể lưu khóa đào tạo.',
      deleteFailed: 'Không thể xóa khóa đào tạo.'
    },
    loading: 'Đang tải danh sách khóa đào tạo...',
    noData: 'Không tìm thấy khóa đào tạo',
    showing: 'Đang hiển thị: {count}'
  },
  trainingResults: {
    title: 'Kết quả đào tạo',
    home: 'Trang chủ',
    createResult: 'Tạo kết quả',
    editResult: 'Sửa kết quả',
    loadingCourses: 'Đang tải khóa học...',
    filters: {
      driver: 'Mã tài xế', course: 'Khóa học', result: 'Kết quả',
      allCourses: 'Tất cả khóa học', allResults: 'Tất cả'
    },
    columns: {
      id: 'ID', driver: 'Mã tài xế', course: 'Mã khóa học', attempt: 'Lần thi',
      score: 'Điểm', result: 'Kết quả', completedAt: 'Ngày hoàn thành',
      certificateNumber: 'Số chứng nhận', createdAt: 'Ngày tạo', actions: 'Thao tác'
    },
    form: {
      driver: 'Mã tài xế', course: 'Khóa học', attempt: 'Lần thi', score: 'Điểm',
      completedAt: 'Ngày hoàn thành', certificateNumber: 'Số chứng nhận',
      selectCourse: 'Chọn khóa học'
    },
    confirmDelete: 'Xóa kết quả đào tạo #{id}?',
    success: {
      created: 'Đã tạo kết quả đào tạo.',
      updated: 'Đã cập nhật kết quả đào tạo.',
      deleted: 'Đã xóa kết quả đào tạo.'
    },
    errors: {
      invalidDriver: 'Mã tài xế phải là số nguyên dương.',
      courseRequired: 'Vui lòng chọn khóa học.',
      invalidAttempt: 'Lần thi phải lớn hơn 0.',
      invalidScore: 'Điểm phải lớn hơn hoặc bằng 0.',
      certificateTooLong: 'Số chứng nhận không được vượt quá 50 ký tự.',
      loadFailed: 'Không thể tải kết quả đào tạo.',
      saveFailed: 'Không thể lưu kết quả đào tạo.',
      deleteFailed: 'Không thể xóa kết quả đào tạo.'
    },
    loading: 'Đang tải kết quả đào tạo...',
    noData: 'Không tìm thấy kết quả đào tạo',
    showing: 'Đang hiển thị: {count}'
  },
  evaluations: {
    title: 'Đánh giá tài xế',
    home: 'Trang chủ',
    createEvaluation: 'Tạo đánh giá',
    editEvaluation: 'Sửa đánh giá',
    filters: {
      driver: 'Mã tài xế', month: 'Tháng', year: 'Năm', grade: 'Xếp loại',
      allMonths: 'Tất cả các tháng', allGrades: 'Tất cả'
    },
    columns: {
      id: 'ID', driver: 'Mã tài xế', month: 'Tháng', year: 'Năm',
      kpiScore: 'Điểm KPI', customerRating: 'Đánh giá khách hàng', safetyScore: 'Điểm an toàn',
      grade: 'Xếp loại', acknowledged: 'Đã xác nhận', evaluator: 'Mã người đánh giá',
      createdAt: 'Ngày tạo', updatedAt: 'Ngày cập nhật', actions: 'Thao tác'
    },
    form: {
      driver: 'Mã tài xế', month: 'Tháng đánh giá', year: 'Năm đánh giá',
      kpiScore: 'Điểm KPI', customerRating: 'Đánh giá khách hàng', safetyScore: 'Điểm an toàn',
      grade: 'Xếp loại chung', managerNote: 'Ghi chú quản lý', evaluator: 'Mã người đánh giá',
      isAcknowledged: 'Đã xác nhận', acknowledgedAt: 'Ngày xác nhận',
      selectMonth: 'Chọn tháng', noGrade: 'Chưa xếp loại'
    },
    confirmDelete: 'Xóa đánh giá tài xế #{id}?',
    success: {
      created: 'Đã tạo đánh giá tài xế.',
      updated: 'Đã cập nhật đánh giá tài xế.',
      deleted: 'Đã xóa đánh giá tài xế.'
    },
    errors: {
      invalidDriver: 'Mã tài xế phải là số nguyên dương.',
      invalidMonth: 'Tháng đánh giá phải nằm trong khoảng từ 1 đến 12.',
      invalidYear: 'Năm đánh giá phải từ 2020 trở lên.',
      invalidKpi: 'Điểm KPI phải nằm trong khoảng từ 0 đến 100.',
      invalidRating: 'Đánh giá khách hàng phải nằm trong khoảng từ 0 đến 5.',
      invalidSafety: 'Điểm an toàn phải nằm trong khoảng từ 0 đến 100.',
      invalidGrade: 'Xếp loại không hợp lệ.',
      invalidEvaluator: 'Mã người đánh giá phải là số nguyên dương.',
      loadFailed: 'Không thể tải danh sách đánh giá.',
      saveFailed: 'Không thể lưu đánh giá.',
      deleteFailed: 'Không thể xóa đánh giá.'
    },
    loading: 'Đang tải danh sách đánh giá...',
    noData: 'Không tìm thấy đánh giá',
    showing: 'Đang hiển thị: {count}'
  },
  leave: {
    title: 'Đơn nghỉ phép',
    home: 'Trang chủ',
    createRequest: 'Tạo đơn nghỉ phép',
    editRequest: 'Sửa đơn nghỉ phép',
    approve: 'Duyệt',
    reject: 'Từ chối',
    filters: {
      driver: 'Mã tài xế', status: 'Trạng thái', leaveType: 'Loại nghỉ',
      fromDate: 'Từ ngày', toDate: 'Đến ngày', allStatuses: 'Tất cả trạng thái',
      allTypes: 'Tất cả loại nghỉ'
    },
    columns: {
      id: 'ID', driver: 'Mã tài xế', leaveType: 'Loại nghỉ', startDate: 'Ngày bắt đầu',
      endDate: 'Ngày kết thúc', leaveDays: 'Số ngày nghỉ', reason: 'Lý do', status: 'Trạng thái',
      approvedBy: 'Người duyệt', approvedAt: 'Ngày duyệt',
      rejectedReason: 'Lý do từ chối', createdAt: 'Ngày tạo', updatedAt: 'Ngày cập nhật',
      actions: 'Thao tác'
    },
    form: {
      driver: 'Mã tài xế', leaveType: 'Loại nghỉ', startDate: 'Ngày bắt đầu',
      endDate: 'Ngày kết thúc', reason: 'Lý do', status: 'Trạng thái'
    },
    confirmDelete: 'Xóa đơn nghỉ phép #{id}?',
    confirmApprove: 'Duyệt đơn nghỉ phép #{id}?',
    prompts: { approveNote: 'Ghi chú duyệt (không bắt buộc)', rejectReason: 'Lý do từ chối' },
    success: {
      created: 'Đã tạo đơn nghỉ phép.',
      updated: 'Đã cập nhật đơn nghỉ phép.',
      deleted: 'Đã xóa đơn nghỉ phép.',
      approved: 'Đã duyệt đơn nghỉ phép.',
      rejected: 'Đã từ chối đơn nghỉ phép.'
    },
    errors: {
      invalidDriver: 'Mã tài xế phải là số nguyên dương.',
      invalidLeaveType: 'Loại nghỉ không hợp lệ.',
      startDateRequired: 'Vui lòng chọn ngày bắt đầu.',
      endDateRequired: 'Vui lòng chọn ngày kết thúc.',
      invalidDateRange: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      invalidStatus: 'Trạng thái không hợp lệ.',
      rejectReasonRequired: 'Vui lòng nhập lý do từ chối.',
      rejectReasonTooLong: 'Lý do từ chối không được vượt quá 500 ký tự.',
      loadFailed: 'Không thể tải danh sách đơn nghỉ phép.',
      saveFailed: 'Không thể lưu đơn nghỉ phép.',
      deleteFailed: 'Không thể xóa đơn nghỉ phép.',
      approveFailed: 'Không thể duyệt đơn nghỉ phép.',
      rejectFailed: 'Không thể từ chối đơn nghỉ phép.'
    },
    loading: 'Đang tải danh sách đơn nghỉ phép...',
    noData: 'Không tìm thấy đơn nghỉ phép',
    showing: 'Đang hiển thị: {count}'
  },
  driverDetail: {
    title: 'Chi tiết tài xế',
    backToDrivers: 'Quay lại danh sách tài xế',
    loading: 'Đang tải chi tiết tài xế...',
    expiringSoon: 'Sắp hết hạn',
    sections: { profile: 'Hồ sơ', licenses: 'Bằng lái', healthRecords: 'Hồ sơ sức khỏe', contracts: 'Hợp đồng', account: 'Tài khoản hệ thống' },
    actions: {
      linkAccount: 'Liên kết tài khoản', unlinkAccount: 'Hủy liên kết',
      addLicense: 'Thêm bằng lái', editLicense: 'Sửa', deleteLicense: 'Xóa',
      addHealth: 'Thêm hồ sơ sức khỏe', editHealth: 'Sửa', deleteHealth: 'Xóa',
      addContract: 'Thêm hợp đồng', editContract: 'Sửa', deleteContract: 'Xóa'
    },
    fields: {
      driverCode: 'Mã tài xế', fullName: 'Họ tên', phone: 'Số điện thoại', email: 'Email',
      citizenId: 'CCCD', gender: 'Giới tính', dateOfBirth: 'Ngày sinh',
      address: 'Địa chỉ', status: 'Trạng thái', hireDate: 'Ngày vào làm',
      emergencyContact: 'Liên hệ khẩn cấp', account: 'Tài khoản liên kết'
    },
    columns: {
      number: 'STT', licenseNumber: 'Số bằng', licenseClass: 'Hạng',
      issueDate: 'Ngày cấp', expiryDate: 'Ngày hết hạn', issuingAuthority: 'Cơ quan cấp',
      status: 'Trạng thái', actions: 'Thao tác', healthCode: 'Mã giấy khám',
      hospital: 'Bệnh viện', doctor: 'Bác sĩ', result: 'Kết quả',
      contractCode: 'Mã hợp đồng', contractType: 'Loại', position: 'Chức danh',
      baseSalary: 'Lương cơ bản', startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc'
    },
    linkModal: {
      title: 'Liên kết tài khoản', searchLabel: 'Tìm theo username hoặc email',
      searchPlaceholder: 'Nhập từ khóa...', loading: 'Đang tải tài khoản...', noResults: 'Không có kết quả'
    },
    licenseForm: {
      addTitle: 'Thêm bằng lái', editTitle: 'Cập nhật bằng lái', licenseNumber: 'Số bằng',
      licenseClass: 'Hạng bằng', issueDate: 'Ngày cấp', expiryDate: 'Ngày hết hạn',
      issuingAuthority: 'Cơ quan cấp', status: 'Trạng thái'
    },
    healthForm: {
      addTitle: 'Thêm hồ sơ sức khỏe', editTitle: 'Cập nhật hồ sơ sức khỏe',
      certificateCode: 'Mã giấy khám', hospital: 'Bệnh viện', doctor: 'Bác sĩ',
      result: 'Kết quả', issueDate: 'Ngày cấp', expiryDate: 'Ngày hết hạn', note: 'Ghi chú'
    },
    contractForm: {
      addTitle: 'Thêm hợp đồng', editTitle: 'Cập nhật hợp đồng', contractCode: 'Mã hợp đồng',
      contractType: 'Loại hợp đồng', position: 'Chức danh', baseSalary: 'Lương cơ bản',
      startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', probationEndDate: 'Ngày kết thúc thử việc',
      signedAt: 'Ngày ký', status: 'Trạng thái'
    },
    confirm: {
      unlinkAccount: 'Bạn có chắc muốn hủy liên kết tài khoản?',
      deleteLicense: 'Bạn có chắc muốn xóa bằng lái {value}?',
      deleteHealth: 'Bạn có chắc muốn xóa hồ sơ {value}?',
      deleteContract: 'Bạn có chắc muốn xóa hợp đồng {value}?'
    },
    success: {
      linked: 'Liên kết tài khoản thành công.', unlinked: 'Hủy liên kết tài khoản thành công.',
      licenseCreated: 'Thêm bằng lái thành công.', licenseUpdated: 'Cập nhật bằng lái thành công.', licenseDeleted: 'Xóa bằng lái thành công.',
      healthCreated: 'Thêm hồ sơ sức khỏe thành công.', healthUpdated: 'Cập nhật hồ sơ sức khỏe thành công.', healthDeleted: 'Xóa hồ sơ sức khỏe thành công.',
      contractCreated: 'Thêm hợp đồng thành công.', contractUpdated: 'Cập nhật hợp đồng thành công.', contractDeleted: 'Xóa hợp đồng thành công.'
    },
    errors: { required: 'Bắt buộc', notFound: 'Không tìm thấy tài xế' },
    noData: { account: 'Chưa liên kết tài khoản', licenses: 'Chưa có bằng lái', health: 'Chưa có hồ sơ sức khỏe', contracts: 'Chưa có hợp đồng' }
  },
  payrollPeriods: {
    title: 'Kỳ lương', home: 'Trang chủ', createPeriod: 'Tạo kỳ lương', editPeriod: 'Sửa kỳ lương',
    closePeriod: 'Đóng kỳ', generatePayroll: 'Tính lương', viewSummary: 'Xem tóm tắt', openSummary: 'Mở tổng hợp',
    filters: { month: 'Tháng', year: 'Năm', allStatuses: 'Tất cả trạng thái' },
    columns: { period: 'Tháng/Năm', startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', status: 'Trạng thái', totalDriversPaid: 'Số tài xế đã trả', closedAt: 'Ngày đóng', closedBy: 'Người đóng', actions: 'Thao tác' },
    form: { month: 'Tháng', year: 'Năm', startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', status: 'Trạng thái' },
    summaryModal: { title: 'Tóm tắt lương', period: 'Kỳ lương', driverCode: 'Mã tài xế', fullName: 'Họ tên', baseSalary: 'Lương cơ bản', overtimePay: 'Tiền tăng ca', penaltyTotal: 'Tổng tiền phạt', insurance: 'Bảo hiểm', grossSalary: 'Lương gộp', netSalary: 'Lương thực nhận', status: 'Trạng thái', loading: 'Đang tải tóm tắt...', noData: 'Không có dữ liệu tóm tắt' },
    confirm: { delete: 'Xóa kỳ lương {period}?', close: 'Đóng kỳ lương {period}?', generate: 'Tính lương cho kỳ {period}?' },
    success: { created: 'Đã tạo kỳ lương.', updated: 'Đã cập nhật kỳ lương.', deleted: 'Đã xóa kỳ lương.', closed: 'Đã đóng kỳ lương.', generated: 'Đã tính lương thành công.' },
    errors: { invalidMonth: 'Tháng phải nằm trong khoảng từ 1 đến 12.', invalidYear: 'Năm phải từ 2020 trở lên.', startDateRequired: 'Vui lòng chọn ngày bắt đầu.', endDateRequired: 'Vui lòng chọn ngày kết thúc.', invalidDateRange: 'Ngày kết thúc phải lớn hơn ngày bắt đầu.', invalidStatus: 'Trạng thái không hợp lệ.' },
    loading: 'Đang tải kỳ lương...', noData: 'Không tìm thấy kỳ lương', showing: 'Đang hiển thị: {count}'
  },
  payrollSummary: {
    title: 'Tổng hợp lương', backToPeriods: 'Quay lại kỳ lương', period: 'Kỳ lương', refresh: 'Làm mới tổng hợp', refreshing: 'Đang làm mới...', generatePayroll: 'Tính lương', generating: 'Đang tính...',
    periodFields: { monthYear: 'Tháng/Năm', startDate: 'Ngày bắt đầu', endDate: 'Ngày kết thúc', status: 'Trạng thái', totalDriversPaid: 'Số tài xế đã trả', closedAt: 'Ngày đóng', closedBy: 'Người đóng' },
    sections: { records: 'Bảng lương' },
    columns: { driverCode: 'Mã tài xế', fullName: 'Họ tên', baseSalary: 'Lương cơ bản', overtimePay: 'Tiền tăng ca', allowanceTotal: 'Tổng phụ cấp', bonusTotal: 'Tổng thưởng', penaltyTotal: 'Tổng tiền phạt', insuranceAmount: 'Bảo hiểm', taxAmount: 'Thuế', grossSalary: 'Lương gộp', netSalary: 'Lương thực nhận', payrollStatus: 'Trạng thái lương', approvedAt: 'Ngày duyệt', approvedBy: 'Người duyệt', id: 'ID', driverId: 'Mã tài xế', status: 'Trạng thái', paidAt: 'Ngày trả', actions: 'Thao tác', openDetail: 'Mở chi tiết' },
    confirm: { generate: 'Tính lương cho kỳ {period}?' },
    success: { refreshed: 'Đã làm mới tổng hợp.', generated: 'Đã tính lương thành công.' },
    loading: { page: 'Đang tải tổng hợp lương...', summary: 'Đang tải tóm tắt...', generating: 'Đang tính lương...', records: 'Đang tải bảng lương...' },
    noSummaryData: 'Không có dữ liệu tổng hợp lương.', noRecords: 'Không có bảng lương.'
  },
  payrollDetail: {
    title: 'Chi tiết lương', back: 'Quay lại', payrollNumber: 'Bảng lương #{id}',
    sections: { items: 'Các khoản lương', audit: 'Lịch sử thay đổi' },
    actions: { approve: 'Duyệt', reject: 'Từ chối', markPaid: 'Đánh dấu đã trả' },
    fields: { id: 'ID', driverId: 'Mã tài xế', periodId: 'Mã kỳ lương', status: 'Trạng thái', baseSalary: 'Lương cơ bản', tripCount: 'Số chuyến', overtimePay: 'Tiền tăng ca', allowanceTotal: 'Tổng phụ cấp', bonusTotal: 'Tổng thưởng', penaltyTotal: 'Tổng tiền phạt', insuranceAmount: 'Bảo hiểm', taxAmount: 'Thuế', grossSalary: 'Lương gộp', netSalary: 'Lương thực nhận', approvedBy: 'Người duyệt', approvedAt: 'Ngày duyệt', paidAt: 'Ngày trả', createdAt: 'Ngày tạo', updatedAt: 'Ngày cập nhật' },
    columns: { itemType: 'Loại khoản', description: 'Mô tả', amount: 'Số tiền', deduction: 'Khấu trừ', createdAt: 'Ngày tạo', action: 'Thao tác', oldNet: 'Lương cũ', newNet: 'Lương mới', changedBy: 'Người thay đổi', note: 'Ghi chú' },
    prompts: { approveNote: 'Ghi chú duyệt (không bắt buộc):', rejectReason: 'Lý do từ chối (không bắt buộc):', paidDate: 'Ngày trả (không bắt buộc, YYYY-MM-DD hoặc ISO):' },
    success: { approved: 'Đã duyệt bảng lương.', rejected: 'Đã từ chối bảng lương.', paid: 'Đã đánh dấu bảng lương là đã trả.' },
    loading: 'Đang tải chi tiết lương...', noItems: 'Không có khoản lương.', noAudit: 'Không có lịch sử thay đổi.'
  },
  violations: {
    title: 'Vi phạm', home: 'Trang chủ', createViolation: 'Tạo vi phạm', editViolation: 'Sửa vi phạm', resolve: 'Xử lý', appeal: 'Khiếu nại',
    filters: { driverId: 'Mã tài xế', fromDate: 'Từ ngày', toDate: 'Đến ngày', allStatuses: 'Tất cả trạng thái', allLevels: 'Tất cả mức độ', allAppealed: 'Tất cả tình trạng khiếu nại', appealed: 'Đã khiếu nại', notAppealed: 'Chưa khiếu nại' },
    columns: { id: 'ID', driverId: 'Mã tài xế', code: 'Mã', date: 'Ngày', content: 'Nội dung', level: 'Mức độ', penaltyAmount: 'Tiền phạt', action: 'Xử lý', status: 'Trạng thái', appealed: 'Khiếu nại', resolvedAt: 'Ngày xử lý', createdBy: 'Người tạo', actions: 'Thao tác' },
    form: { driverId: 'Mã tài xế', code: 'Mã vi phạm', date: 'Ngày vi phạm', penaltyAmount: 'Tiền phạt', level: 'Mức độ', status: 'Trạng thái', content: 'Nội dung', action: 'Xử lý', appealed: 'Đã khiếu nại' },
    confirm: { delete: 'Xóa vi phạm #{id}?' },
    prompts: { appealNote: 'Ghi chú khiếu nại (không bắt buộc):', resolveNote: 'Ghi chú xử lý (không bắt buộc):', resolvedAt: 'Ngày xử lý (không bắt buộc, YYYY-MM-DD):' },
    success: { created: 'Đã tạo vi phạm.', updated: 'Đã cập nhật vi phạm.', deleted: 'Đã xóa vi phạm.', appealed: 'Đã ghi nhận khiếu nại.', resolved: 'Đã xử lý vi phạm.' },
    errors: { invalidDriver: 'Mã tài xế phải là số nguyên dương.', dateRequired: 'Vui lòng chọn ngày vi phạm.', contentRequired: 'Vui lòng nhập nội dung.', invalidLevel: 'Mức độ không hợp lệ.', invalidPenalty: 'Tiền phạt phải lớn hơn hoặc bằng 0.', invalidStatus: 'Trạng thái không hợp lệ.' },
    loading: 'Đang tải danh sách vi phạm...', noData: 'Không tìm thấy vi phạm', showing: 'Đang hiển thị: {count}'
  },
  dashboard: {
    title: 'Tổng quan',
    subtitle: 'Tổng quan vận hành theo tháng',
    filters: {
      year: 'Năm',
      month: 'Tháng'
    },
    loading: 'Đang tải tổng quan...',
    refreshing: 'Đang làm mới...',
    success: {
      refreshed: 'Đã làm mới tổng quan.'
    },
    kpi: {
      totalDrivers: 'Tổng tài xế',
      attendanceRecords: 'Lượt chấm công',
      paidPayroll: 'Tổng lương đã trả',
      pendingPayrolls: 'Bảng lương chờ xử lý',
      pendingLeave: 'Đơn nghỉ chờ xử lý',
      openViolations: 'Vi phạm đang mở',
      trainingPassRate: 'Tỷ lệ đạt đào tạo',
      averageKpiScore: 'Điểm KPI trung bình'
    },
    sections: {
      drivers: 'Tài xế',
      attendance: 'Chấm công',
      payroll: 'Lương',
      violations: 'Vi phạm',
      training: 'Đào tạo',
      evaluations: 'Đánh giá',
      leave: 'Nghỉ phép'
    },
    metrics: {
      active: 'Đang hoạt động',
      probation: 'Thử việc',
      suspended: 'Tạm ngưng',
      terminated: 'Đã nghỉ việc',
      present: 'Có mặt',
      absent: 'Vắng mặt',
      leave: 'Nghỉ phép',
      holiday: 'Ngày lễ',
      halfDay: 'Nửa ngày',
      overtimeHours: 'Giờ tăng ca',
      tripCount: 'Số chuyến',
      draft: 'Bản nháp',
      pending: 'Đang chờ',
      approved: 'Đã duyệt',
      paid: 'Đã thanh toán',
      rejected: 'Bị từ chối',
      grossSalary: 'Tổng lương',
      netSalary: 'Lương thực nhận',
      open: 'Đang mở',
      resolved: 'Đã xử lý',
      appealed: 'Đã khiếu nại',
      dismissed: 'Đã hủy bỏ',
      penaltyAmount: 'Tiền phạt',
      coursesTotal: 'Tổng khóa học',
      scheduledCourses: 'Khóa đã lên lịch',
      ongoingCourses: 'Khóa đang diễn ra',
      completedCourses: 'Khóa đã hoàn thành',
      cancelledCourses: 'Khóa đã hủy',
      resultsPending: 'Kết quả đang chờ',
      pass: 'Đạt',
      fail: 'Không đạt',
      passRate: 'Tỷ lệ đạt',
      averageKpiScore: 'Điểm KPI trung bình',
      averageCustomerRating: 'Đánh giá khách hàng trung bình',
      averageSafetyScore: 'Điểm an toàn trung bình',
      grade: 'Xếp loại {grade}',
      cancelled: 'Đã hủy',
      leaveDaysTotal: 'Tổng ngày nghỉ'
    },
    errors: {
      invalidYear: 'Năm phải là số nguyên từ 2020 trở lên.',
      invalidMonth: 'Tháng phải nằm trong khoảng từ 1 đến 12.',
      loadFailed: 'Không thể tải dữ liệu tổng quan.'
    }
  },
  reports: {
    title: 'Báo cáo',
    subtitle: 'Xem các báo cáo vận hành',
    reportType: 'Loại báo cáo',
    generate: 'Tạo báo cáo',
    generating: 'Đang tạo...',
    reset: 'Đặt lại',
    exportExcel: 'Xuất Excel',
    exportPdf: 'Xuất PDF',
    exportingExcel: 'Đang xuất Excel...',
    exportingPdf: 'Đang xuất PDF...',
    rowsPerPage: 'Số dòng mỗi trang',
    types: {
      attendance: 'Chấm công',
      payroll: 'Lương',
      leave: 'Đơn nghỉ phép',
      violations: 'Vi phạm',
      trainingResults: 'Kết quả đào tạo'
    },
    filters: {
      all: 'Tất cả',
      fromDate: 'Từ ngày',
      toDate: 'Đến ngày',
      driverId: 'Mã tài xế',
      status: 'Trạng thái',
      year: 'Năm',
      month: 'Tháng',
      periodId: 'Mã kỳ lương',
      leaveType: 'Loại nghỉ',
      level: 'Mức độ',
      courseId: 'Mã khóa học',
      result: 'Kết quả'
    },
    summary: {
      totalRecords: 'Tổng bản ghi',
      present: 'Có mặt',
      absent: 'Vắng mặt',
      overtimeHours: 'Giờ tăng ca',
      tripCount: 'Số chuyến',
      grossSalaryTotal: 'Tổng lương gộp',
      netSalaryTotal: 'Tổng lương thực nhận',
      paidNetSalaryTotal: 'Tổng lương đã trả',
      pending: 'Đang chờ',
      approved: 'Đã duyệt',
      rejected: 'Bị từ chối',
      cancelled: 'Đã hủy',
      leaveDaysTotal: 'Tổng ngày nghỉ',
      open: 'Đang mở',
      resolved: 'Đã xử lý',
      appealed: 'Đã khiếu nại',
      dismissed: 'Đã hủy bỏ',
      penaltyAmountTotal: 'Tổng tiền phạt',
      pass: 'Đạt',
      fail: 'Không đạt',
      passRate: 'Tỷ lệ đạt'
    },
    columns: {
      id: 'ID',
      driverId: 'Mã tài xế',
      workDate: 'Ngày làm việc',
      status: 'Trạng thái',
      checkIn: 'Giờ vào',
      checkOut: 'Giờ ra',
      totalHours: 'Tổng giờ',
      overtimeHours: 'Giờ tăng ca',
      tripCount: 'Số chuyến',
      source: 'Nguồn',
      note: 'Ghi chú',
      periodId: 'Mã kỳ lương',
      grossSalary: 'Lương gộp',
      netSalary: 'Lương thực nhận',
      approvedAt: 'Ngày duyệt',
      paidAt: 'Ngày trả',
      leaveType: 'Loại nghỉ',
      startDate: 'Ngày bắt đầu',
      endDate: 'Ngày kết thúc',
      leaveDays: 'Số ngày nghỉ',
      reason: 'Lý do',
      approvedBy: 'Người duyệt',
      rejectedReason: 'Lý do từ chối',
      code: 'Mã',
      date: 'Ngày',
      content: 'Nội dung',
      level: 'Mức độ',
      penaltyAmount: 'Tiền phạt',
      appealed: 'Khiếu nại',
      resolvedAt: 'Ngày xử lý',
      courseId: 'Mã khóa học',
      attempt: 'Lần thi',
      score: 'Điểm',
      result: 'Kết quả',
      completedAt: 'Ngày hoàn thành',
      certificateNumber: 'Số chứng nhận',
      createdAt: 'Ngày tạo'
    },
    validation: {
      invalidDateRange: 'Đến ngày phải lớn hơn hoặc bằng Từ ngày.',
      invalidYear: 'Năm phải là số nguyên từ 2020 trở lên.',
      invalidMonth: 'Tháng phải nằm trong khoảng từ 1 đến 12.',
      positiveInteger: '{field} phải là số nguyên dương.',
      invalidLimit: 'Giới hạn phải là 10, 25, 50 hoặc 100.'
    },
    success: {
      excelExported: 'Đã xuất Excel thành công.',
      pdfExported: 'Đã xuất PDF thành công.'
    },
    selectAndGenerate: 'Chọn bộ lọc và tạo báo cáo.',
    loading: 'Đang tải báo cáo...',
    noAvailable: 'Bạn không có báo cáo nào khả dụng.',
    noData: 'Không có dữ liệu báo cáo'
  },
  schedule: {
    title: 'Lịch làm việc',
    subtitle: 'Quản lý ca làm và phân công tài xế',
    tabs: {
      workShifts: 'Ca làm',
      assignments: 'Phân công tài xế'
    },
    filters: {
      searchWorkShifts: 'Tìm mã hoặc tên ca',
      allActiveStates: 'Tất cả trạng thái hoạt động',
      allDrivers: 'Tất cả tài xế',
      allShifts: 'Tất cả ca làm',
      allStatuses: 'Tất cả trạng thái',
      allTypes: 'Tất cả loại phân công'
    },
    columns: {
      shiftCode: 'Mã ca',
      shiftName: 'Tên ca',
      defaultStart: 'Giờ bắt đầu mặc định',
      defaultEnd: 'Giờ kết thúc mặc định',
      active: 'Hoạt động',
      description: 'Mô tả',
      driver: 'Tài xế',
      shift: 'Ca làm',
      start: 'Bắt đầu',
      end: 'Kết thúc',
      type: 'Loại',
      status: 'Trạng thái',
      location: 'Địa điểm',
      actions: 'Thao tác'
    },
    actions: {
      createWorkShift: 'Tạo ca làm',
      createAssignment: 'Tạo phân công'
    },
    workShifts: {
      createTitle: 'Tạo ca làm',
      editTitle: 'Sửa ca làm'
    },
    assignments: {
      createTitle: 'Tạo phân công tài xế',
      editTitle: 'Sửa phân công tài xế'
    },
    form: {
      shiftCode: 'Mã ca',
      shiftName: 'Tên ca',
      defaultStartTime: 'Giờ bắt đầu mặc định',
      defaultEndTime: 'Giờ kết thúc mặc định',
      description: 'Mô tả',
      isActive: 'Đang hoạt động',
      driver: 'Tài xế',
      selectDriver: 'Chọn tài xế',
      shift: 'Ca làm',
      selectShift: 'Chọn ca làm',
      startDateTime: 'Thời gian bắt đầu',
      endDateTime: 'Thời gian kết thúc',
      assignmentType: 'Loại phân công',
      status: 'Trạng thái',
      location: 'Địa điểm',
      taskDescription: 'Mô tả nhiệm vụ',
      notes: 'Ghi chú'
    },
    confirm: {
      deleteWorkShift: 'Xóa ca làm {code}?',
      deleteAssignment: 'Xóa phân công #{id}?'
    },
    success: {
      workShiftCreated: 'Đã tạo ca làm.',
      workShiftUpdated: 'Đã cập nhật ca làm.',
      workShiftDeleted: 'Đã xóa ca làm.',
      assignmentCreated: 'Đã tạo phân công tài xế.',
      assignmentUpdated: 'Đã cập nhật phân công tài xế.',
      assignmentDeleted: 'Đã xóa phân công tài xế.'
    },
    errors: {
      shiftCodeRequired: 'Vui lòng nhập mã ca.',
      shiftCodeTooLong: 'Mã ca không được vượt quá 30 ký tự.',
      shiftNameRequired: 'Vui lòng nhập tên ca.',
      shiftNameTooLong: 'Tên ca không được vượt quá 100 ký tự.',
      startTimeRequired: 'Vui lòng chọn giờ bắt đầu mặc định.',
      endTimeRequired: 'Vui lòng chọn giờ kết thúc mặc định.',
      descriptionTooLong: 'Mô tả không được vượt quá 500 ký tự.',
      driverRequired: 'Vui lòng chọn tài xế.',
      shiftRequired: 'Vui lòng chọn ca làm.',
      startDateTimeRequired: 'Vui lòng chọn thời gian bắt đầu.',
      endDateTimeRequired: 'Vui lòng chọn thời gian kết thúc.',
      assignmentTypeInvalid: 'Loại phân công không hợp lệ.',
      assignmentStatusInvalid: 'Trạng thái phân công không hợp lệ.',
      assignmentTimeInvalid: 'Thời gian bắt đầu phải trước thời gian kết thúc.',
      locationTooLong: 'Địa điểm không được vượt quá 255 ký tự.',
      taskTooLong: 'Mô tả nhiệm vụ không được vượt quá 500 ký tự.',
      notesTooLong: 'Ghi chú không được vượt quá 500 ký tự.'
    },
    loading: {
      workShifts: 'Đang tải ca làm...',
      assignments: 'Đang tải phân công tài xế...'
    },
    noData: {
      workShifts: 'Không tìm thấy ca làm',
      assignments: 'Không tìm thấy phân công tài xế'
    },
    managementProfileUpdates: {
    title: 'Yêu cầu cập nhật hồ sơ',
    subtitle: 'Quản lý yêu cầu cập nhật hồ sơ từ tài xế',
    filters: {
      status: 'Trạng thái',
      allStatuses: 'Tất cả trạng thái',
      dateFrom: 'Từ ngày',
      dateTo: 'Đến ngày',
      searchPlaceholder: 'Tìm kiếm...'
    },
    columns: {
      requestId: 'Mã yêu cầu',
      driver: 'Tài xế',
      driverCode: 'Mã TX',
      submittedAt: 'Thời gian gửi',
      status: 'Trạng thái',
      updatedAt: 'Ngày cập nhật',
      actions: 'Thao tác'
    },
    actions: {
      viewDetail: 'Xem chi tiết',
      approve: 'Phê duyệt',
      reject: 'Từ chối'
    },
    detail: {
      title: 'Chi tiết yêu cầu cập nhật hồ sơ',
      driverInformation: 'Thông tin tài xế',
      currentValues: 'Dữ liệu hiện tại',
      requestedChanges: 'Dữ liệu yêu cầu thay đổi',
      responseNote: 'Ghi chú phản hồi',
      submittedTime: 'Thời gian gửi',
      respondedTime: 'Thời gian xử lý',
      status: 'Trạng thái',
      old: 'Cũ',
      new: 'Mới'
    },
    approveModal: {
      title: 'Phê duyệt yêu cầu',
      confirmMessage: 'Bạn có chắc chắn muốn phê duyệt yêu cầu này?',
      responseNote: 'Ghi chú (Tùy chọn)',
      responseNotePlaceholder: 'Thêm ghi chú cho tài xế...',
      cancel: 'Hủy',
      submit: 'Phê duyệt',
      submitting: 'Đang xử lý...'
    },
    rejectModal: {
      title: 'Từ chối yêu cầu',
      reason: 'Lý do từ chối',
      reasonPlaceholder: 'Vui lòng cung cấp lý do từ chối yêu cầu này...',
      reasonRequired: 'Vui lòng nhập lý do',
      cancel: 'Hủy',
      submit: 'Từ chối',
      submitting: 'Đang xử lý...'
    },
    staleDataAlert: {
      title: 'Dữ liệu không đồng bộ',
      message: 'Thông tin tài xế đã thay đổi kể từ khi yêu cầu được tạo. Vui lòng tải lại dữ liệu và xem xét lại trước khi phê duyệt.',
      ok: 'Tôi đã hiểu'
    },
    success: {
      approved: 'Đã phê duyệt yêu cầu thành công.',
      rejected: 'Đã từ chối yêu cầu thành công.'
    },
    errors: {
      notFound: 'Không tìm thấy yêu cầu.',
      notPending: 'Yêu cầu không còn ở trạng thái chờ duyệt.',
      staleData: 'Phát hiện dữ liệu không đồng bộ. Vui lòng xem xét lại.',
      approveFailed: 'Phê duyệt yêu cầu thất bại.',
      rejectFailed: 'Từ chối yêu cầu thất bại.',
      validationFailed: 'Dữ liệu không hợp lệ.'
    }
  },
  pagination: {
      showing: 'Đang hiển thị {start}-{end} trên {total}'
    }
  },
  driverPortal: {
    title: 'Cổng thông tin tài xế',
    subtitle: 'Xem hồ sơ lái xe và thông tin công việc cá nhân',
    refresh: 'Làm mới',
    refreshing: 'Đang làm mới...',
    profile: 'Hồ sơ',
    license: 'Giấy phép lái xe',
    noActiveLicense: 'Không có thông tin giấy phép đang hiệu lực.',
    tabs: {
      attendance: 'Chấm công',
      payroll: 'Lương',
      leaveRequests: 'Đơn nghỉ phép',
      trainingResults: 'Kết quả đào tạo',
      violations: 'Vi phạm',
      schedule: 'Lịch làm việc',
      profileUpdates: 'Yêu cầu cập nhật hồ sơ'
    },
    summary: {
      attendanceRecords: 'Lượt chấm công',
      leaveRequests: 'Đơn nghỉ phép',
      trainingResults: 'Kết quả đào tạo',
      violations: 'Vi phạm',
      scheduleAssignments: 'Lịch phân công',
      latestNetSalary: 'Lương thực nhận gần nhất'
    },
    fields: {
      fullName: 'Họ tên',
      driverCode: 'Mã tài xế',
      status: 'Trạng thái',
      phone: 'Điện thoại',
      email: 'Email',
      address: 'Địa chỉ',
      emergencyContact: 'Người liên hệ khẩn cấp',
      emergencyPhone: 'Điện thoại khẩn cấp',
      citizenId: 'Căn cước công dân',
      licenseNumber: 'Số giấy phép',
      class: 'Hạng',
      issueDate: 'Ngày cấp',
      expiryDate: 'Ngày hết hạn',
      authority: 'Nơi cấp'
    },
    filters: {
      year: 'Năm',
      courseId: 'Mã khóa học',
      allStatuses: 'Tất cả trạng thái',
      allMonths: 'Tất cả các tháng',
      allLeaveTypes: 'Tất cả loại nghỉ',
      allResults: 'Tất cả kết quả',
      allLevels: 'Tất cả mức độ'
    },
    columns: {
      workDate: 'Ngày làm việc',
      status: 'Trạng thái',
      checkIn: 'Giờ vào',
      checkOut: 'Giờ ra',
      totalHours: 'Tổng giờ',
      overtimeHours: 'Giờ tăng ca',
      tripCount: 'Số chuyến',
      note: 'Ghi chú',
      period: 'Kỳ lương',
      grossSalary: 'Lương gộp',
      netSalary: 'Lương thực nhận',
      paidAt: 'Ngày trả',
      leaveType: 'Loại nghỉ',
      startDate: 'Ngày bắt đầu',
      endDate: 'Ngày kết thúc',
      leaveDays: 'Số ngày nghỉ',
      reason: 'Lý do',
      rejectedReason: 'Lý do từ chối',
      createdAt: 'Ngày tạo',
      courseCode: 'Mã khóa học',
      courseName: 'Tên khóa học',
      score: 'Điểm',
      result: 'Kết quả',
      completedAt: 'Ngày hoàn thành',
      date: 'Ngày',
      description: 'Mô tả',
      level: 'Mức độ',
      penaltyAmount: 'Tiền phạt',
      actions: 'Thao tác'
    },
    leaveActions: {
      edit: 'Sửa',
      cancel: 'Hủy đơn',
      confirmCancel: 'Hủy đơn nghỉ phép này?'
    },
    payrollActions: {
      viewDetails: 'Xem chi tiết',
      downloadPayslip: 'Tải phiếu lương',
      downloadingPayslip: 'Đang tải...'
    },
    violationActions: {
      appeal: 'Khiếu nại'
    },
    leaveModal: {
      title: 'Tạo đơn nghỉ phép',
      editTitle: 'Sửa đơn nghỉ phép',
      leaveType: 'Loại nghỉ',
      startDate: 'Ngày bắt đầu',
      endDate: 'Ngày kết thúc',
      reason: 'Lý do',
      submit: 'Gửi đơn',
      submitting: 'Đang gửi...',
      update: 'Cập nhật đơn',
      updating: 'Đang cập nhật...'
    },
    appealModal: {
      title: 'Khiếu nại vi phạm',
      subtitle: 'Vi phạm #{id}',
      reason: 'Lý do khiếu nại',
      reasonPlaceholder: 'Mô tả lý do bạn muốn khiếu nại vi phạm này...',
      submit: 'Gửi khiếu nại',
      submitting: 'Đang gửi...',
      characterCount: '{count}/{max} ký tự'
    },
    payrollDetail: {
      title: 'Chi tiết lương',
      loading: 'Đang tải chi tiết lương...',
      items: 'Các khoản lương',
      noItems: 'Không có khoản lương.',
      sections: {
        summary: 'Tóm tắt',
        amounts: 'Các khoản tiền'
      },
      fields: {
        period: 'Kỳ lương',
        status: 'Trạng thái',
        baseSalary: 'Lương cơ bản',
        tripCount: 'Số chuyến',
        overtimePay: 'Tiền tăng ca',
        allowances: 'Phụ cấp',
        bonuses: 'Thưởng',
        penalties: 'Phạt',
        insurance: 'Bảo hiểm',
        tax: 'Thuế',
        grossSalary: 'Lương gộp',
        netSalary: 'Lương thực nhận',
        paidDate: 'Ngày trả'
      },
      columns: {
        itemType: 'Loại khoản',
        description: 'Mô tả',
        quantity: 'Số lượng',
        rate: 'Đơn giá',
        amount: 'Số tiền',
        deduction: 'Khấu trừ'
      }
    },
    schedule: {
      viewDetails: 'Xem chi tiết',
      detailTitle: 'Chi tiết lịch làm việc',
      loading: 'Đang tải lịch làm việc...',
      loadingDetail: 'Đang tải chi tiết lịch...',
      noData: 'Không tìm thấy lịch phân công.',
      filters: {
        dateFrom: 'Từ ngày',
        dateTo: 'Đến ngày',
        status: 'Trạng thái',
        allStatuses: 'Tất cả trạng thái'
      },
      columns: {
        shift: 'Ca làm',
        start: 'Bắt đầu',
        end: 'Kết thúc',
        assignmentType: 'Loại phân công',
        status: 'Trạng thái',
        location: 'Địa điểm',
        task: 'Nhiệm vụ'
      },
      sections: {
        shift: 'Ca làm',
        assignment: 'Phân công'
      },
      fields: {
        shiftCode: 'Mã ca',
        shiftName: 'Tên ca',
        defaultStartTime: 'Giờ bắt đầu mặc định',
        defaultEndTime: 'Giờ kết thúc mặc định',
        start: 'Bắt đầu',
        end: 'Kết thúc',
        assignmentType: 'Loại phân công',
        status: 'Trạng thái',
        location: 'Địa điểm',
        taskDescription: 'Mô tả nhiệm vụ',
        notes: 'Ghi chú',
        createdAt: 'Ngày tạo',
        updatedAt: 'Ngày cập nhật'
      }
    },
    profileUpdates: {
      noChangesDetected: 'Không có thay đổi. Dữ liệu yêu cầu giống với dữ liệu hiện tại.',
      pendingExists: 'Bạn đã có một yêu cầu đang chờ duyệt.',
      submitting: 'Đang gửi...',
      submit: 'Gửi yêu cầu',
      cancelling: 'Đang hủy...',
      cancel: 'Hủy yêu cầu',
      viewDetails: 'Xem chi tiết',
      detailTitle: 'Chi tiết yêu cầu cập nhật hồ sơ',
      currentValues: 'Dữ liệu hiện tại',
      requestedChanges: 'Dữ liệu yêu cầu thay đổi',
      responseNote: 'Ghi chú phản hồi',
      successCreated: 'Đã gửi yêu cầu cập nhật hồ sơ thành công.',
      successCancelled: 'Đã hủy yêu cầu cập nhật hồ sơ.',
      requestedAt: 'Thời gian gửi',
      requestedFields: 'Các trường thay đổi',
      noData: 'Không có yêu cầu cập nhật hồ sơ nào.'
    },
    loading: {
      profile: 'Đang tải hồ sơ tài xế...',
      data: 'Đang tải dữ liệu...'
    },
    success: {
      leaveCreated: 'Đã tạo đơn nghỉ phép thành công.',
      leaveUpdated: 'Đã cập nhật đơn nghỉ phép.',
      leaveCancelled: 'Đã hủy đơn nghỉ phép.',
      violationAppealed: 'Đã gửi khiếu nại thành công.'
    },
    errors: {
      profileNotLinked: 'Tài khoản của bạn chưa được liên kết với hồ sơ tài xế.',
      profileConflict: 'Tài khoản đang liên kết với nhiều hồ sơ tài xế. Vui lòng liên hệ quản trị viên.',
      leaveOverlap: 'Bạn đã có đơn nghỉ trong khoảng thời gian này.',
      loadFailed: 'Không thể tải thông tin của bạn.',
      invalidDateRange: 'Đến ngày phải lớn hơn hoặc bằng Từ ngày.',
      invalidScheduleDateRange: 'Đến ngày phải lớn hơn hoặc bằng Từ ngày.',
      invalidYear: 'Năm phải là số nguyên từ 2020 trở lên.',
      invalidMonth: 'Tháng phải nằm trong khoảng từ 1 đến 12.',
      invalidCourseId: 'Mã khóa học phải là số nguyên dương.',
      leaveTypeRequired: 'Vui lòng chọn loại nghỉ.',
      startDateRequired: 'Vui lòng chọn ngày bắt đầu.',
      endDateRequired: 'Vui lòng chọn ngày kết thúc.',
      invalidLeaveDateRange: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      leaveNotPending: 'Chỉ đơn đang chờ mới có thể thay đổi.',
      leaveNotFound: 'Đơn nghỉ phép không còn khả dụng.',
      noEditableFields: 'Cần có ít nhất một trường có thể chỉnh sửa.',
      leaveUpdateFailed: 'Không thể cập nhật đơn nghỉ phép.',
      leaveCancelFailed: 'Không thể hủy đơn nghỉ phép.',
      payrollNotFound: 'Bảng lương không khả dụng.',
      payrollLoadFailed: 'Không thể tải chi tiết lương.',
      payslipDownloadFailed: 'Không thể tải phiếu lương.',
      violationNotFound: 'Không tìm thấy vi phạm.',
      violationNotAppealable: 'Vi phạm này không còn đủ điều kiện khiếu nại.',
      appealReasonRequired: 'Vui lòng nhập lý do khiếu nại.',
      appealReasonTooLong: 'Lý do không được vượt quá {max} ký tự.',
      appealFailed: 'Gửi khiếu nại thất bại.'
    }
  },
  errors: {
    somethingWentWrong: 'Đã xảy ra lỗi',
    networkError: 'Lỗi kết nối. Vui lòng thử lại.',
    notAuthenticated: 'Vui lòng đăng nhập để tiếp tục.',
    permissionDenied: 'Bạn không có quyền thực hiện thao tác này.',
    leaveDateOverlap: 'Bạn đã có đơn nghỉ trong khoảng thời gian này.',
    driverProfileNotFound: 'Tài khoản của bạn chưa được liên kết với hồ sơ tài xế.',
    driverProfileConflict: 'Tài khoản đang liên kết với nhiều hồ sơ tài xế. Vui lòng liên hệ quản trị viên.',
    invalidReportQuery: 'Bộ lọc báo cáo không hợp lệ.',
    reportExportTooLarge: 'Dữ liệu xuất quá lớn. Vui lòng thu hẹp bộ lọc.',
    reportExportFailed: 'Không thể xuất báo cáo.',
    reportPdfExportFailed: 'Không thể xuất báo cáo PDF.',
    myLeaveRequestNotFound: 'Đơn nghỉ phép không còn khả dụng.',
    myLeaveRequestNotPending: 'Chỉ đơn đang chờ mới có thể thay đổi.',
    myLeaveRequestUpdateEmpty: 'Cần có ít nhất một trường có thể chỉnh sửa.',
    updateMyLeaveRequestFailed: 'Không thể cập nhật đơn nghỉ phép.',
    deleteMyLeaveRequestFailed: 'Không thể hủy đơn nghỉ phép.',
    myPayrollNotFound: 'Bảng lương không khả dụng.',
    getMyPayrollFailed: 'Không thể tải chi tiết lương.',
    getMyPayslipFailed: 'Không thể tải phiếu lương.',
    myViolationNotFound: 'Không tìm thấy vi phạm.',
    myViolationNotAppealable: 'Vi phạm này không còn đủ điều kiện khiếu nại.',
    myViolationAppealReasonRequired: 'Vui lòng nhập lý do khiếu nại.',
    appealMyViolationFailed: 'Gửi khiếu nại thất bại.',
    myAssignmentNotFound: 'Phân công lịch không còn khả dụng.',
    myScheduleDateRangeInvalid: 'Khoảng ngày lịch làm việc không hợp lệ.',
    getMyScheduleFailed: 'Không thể tải lịch làm việc.',
    getMyAssignmentFailed: 'Không thể tải chi tiết lịch làm việc.',
    workShiftNotFound: 'Ca làm không còn khả dụng.',
    workShiftCodeExists: 'Mã ca làm đã tồn tại.',
    workShiftInUse: 'Ca làm đang được dùng bởi phân công còn hiệu lực.',
    workShiftUpdateEmpty: 'Cần có ít nhất một trường có thể chỉnh sửa.',
    createWorkShiftFailed: 'Không thể tạo ca làm.',
    updateWorkShiftFailed: 'Không thể cập nhật ca làm.',
    deleteWorkShiftFailed: 'Không thể xóa ca làm.',
    getWorkShiftsFailed: 'Không thể tải danh sách ca làm.',
    getWorkShiftFailed: 'Không thể tải ca làm.',
    driverAssignmentNotFound: 'Phân công tài xế không còn khả dụng.',
    driverAssignmentUpdateEmpty: 'Cần có ít nhất một trường có thể chỉnh sửa.',
    driverAssignmentTimeInvalid: 'Thời gian bắt đầu phải trước thời gian kết thúc.',
    driverAssignmentOverlap: 'Phân công này bị trùng thời gian với phân công khác.',
    driverAssignmentLeaveConflict: 'Tài xế đang có đơn nghỉ đã duyệt trong thời gian này.',
    driverAssignmentStatusInvalid: 'Chuyển trạng thái phân công không hợp lệ.',
    driverAssignmentNotDeletable: 'Chỉ có thể xóa phân công đã lên lịch hoặc đã hủy.',
    driverNotFound: 'Không tìm thấy tài xế.',
    driverNotAssignable: 'Tài xế không đủ điều kiện phân công.',
    workShiftInactive: 'Ca làm không hoạt động.',
    getDriverAssignmentsFailed: 'Không thể tải danh sách phân công tài xế.',
    getDriverAssignmentFailed: 'Không thể tải phân công tài xế.',
    createDriverAssignmentFailed: 'Không thể tạo phân công tài xế.',
    updateDriverAssignmentFailed: 'Không thể cập nhật phân công tài xế.',
    deleteDriverAssignmentFailed: 'Không thể xóa phân công tài xế.'
  },
  pagination: {
    showing: 'Hiển thị {start}-{end} trên {total}'
  }
}

export default vi
