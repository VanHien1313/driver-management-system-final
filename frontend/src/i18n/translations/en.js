const en = {
  common: {
    loading: 'Loading...',
    refresh: 'Refresh',
    search: 'Search',
    reset: 'Reset',
    create: 'Create',
    edit: 'Edit',
    delete: 'Delete',
    actions: 'Actions',
    status: 'Status',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    home: 'Home',
    logout: 'Logout',
    noData: 'No data',
    noModules: 'No modules available',
    previous: 'Previous',
    next: 'Next',
    yes: 'Yes',
    no: 'No',
    exportExcel: 'Export Excel',
    exportPdf: 'Export PDF',
    somethingWentWrong: 'Something went wrong',
    systemError: 'System error, please try again',
    accessDenied: 'Access denied'
  },
  layout: {
    appName: 'Driver Manager',
    operationsConsole: 'Operations Console',
    signedIn: 'Signed in'
  },
  menu: {
    myPortal: 'My Portal',
    dashboard: 'Dashboard',
    reports: 'Reports',
    drivers: 'Drivers',
    payrollPeriods: 'Payroll Periods',
    attendance: 'Attendance',
    schedule: 'Schedule',
    violations: 'Violations',
    trainingCourses: 'Training Courses',
    trainingResults: 'Training Results',
    driverEvaluations: 'Driver Evaluations',
    leaveRequests: 'Leave Requests',
    profileUpdateRequests: 'Profile Update Requests',
    noModules: 'No modules available'
  },
  auth: {
    loginTitle: 'Login',
    subtitle: 'Sign in to continue',
    username: 'Username',
    password: 'Password',
    login: 'Login',
    loggingIn: 'Logging in...',
    sessionExpired: 'Your session has expired. Please log in again.',
    invalidCredentials: 'Invalid username or password.',
    loginFailed: 'Unable to log in.'
  },
  forbidden: {
    title: 'Access denied',
    message: 'You do not have permission to access this page.',
    goHome: 'Go Home',
    logout: 'Logout'
  },
  language: {
    english: 'English',
    vietnamese: 'Vietnamese',
    selectLanguage: 'Select language',
    shortEn: 'EN',
    shortVi: 'VI'
  },
  status: {
    active: 'Active',
    inactive: 'Inactive',
    locked: 'Locked',
    probation: 'Probation',
    suspended: 'Suspended',
    terminated: 'Terminated',
    scheduled: 'Scheduled',
    inProgress: 'In Progress',
    ongoing: 'Ongoing',
    completed: 'Completed',
    processing: 'Processing',
    closed: 'Closed',
    expired: 'Expired',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    paid: 'Paid',
    draft: 'Draft',
    present: 'Present',
    absent: 'Absent',
    leave: 'Leave',
    holiday: 'Holiday',
    halfDay: 'Half Day',
    pass: 'Pass',
    fail: 'Fail',
    open: 'Open',
    resolved: 'Resolved',
    appealed: 'Appealed',
    dismissed: 'Dismissed',
    light: 'Light',
    medium: 'Medium',
    severe: 'Severe'
  },
  leaveTypes: {
    annual: 'Annual leave',
    sick: 'Sick leave',
    personal: 'Personal leave',
    maternity: 'Maternity leave',
    unpaid: 'Unpaid leave'
  },
  assignmentTypes: {
    shift: 'Shift',
    standby: 'Standby',
    training: 'Training',
    admin: 'Admin',
    other: 'Other'
  },
  gender: {
    male: 'Male',
    female: 'Female',
    other: 'Other'
  },
  licenseStatuses: {
    valid: 'Valid',
    expired: 'Expired',
    revoked: 'Revoked'
  },
  healthResults: {
    pass: 'Pass',
    fail: 'Fail',
    recheck: 'Recheck'
  },
  contractTypes: {
    probation: 'Probation',
    definite: 'Fixed-term',
    indefinite: 'Indefinite-term'
  },
  drivers: {
    title: 'Drivers',
    addDriver: 'Add Driver',
    updateDriver: 'Update Driver',
    searchPlaceholder: 'Search by code, name, phone...',
    filters: { all: 'All' },
    columns: {
      code: 'Code', fullName: 'Full Name', phone: 'Phone', status: 'Status',
      account: 'Account', hireDate: 'Hire Date', detail: 'Detail', actions: 'Actions'
    },
    actions: { view: 'View', edit: 'Edit', link: 'Link', delete: 'Delete' },
    form: {
      driverCode: 'Driver Code', fullName: 'Full Name', dateOfBirth: 'Date of Birth',
      gender: 'Gender', citizenId: 'Citizen ID', phone: 'Phone', email: 'Email',
      address: 'Address', emergencyContact: 'Emergency Contact',
      emergencyPhone: 'Emergency Phone', hireDate: 'Hire Date',
      terminationDate: 'Termination Date', status: 'Status', linkedUserId: 'Linked User ID'
    },
    confirmDelete: 'Delete driver {name}?',
    prompts: { linkUser: 'Enter user ID to link (leave empty to unlink):' },
    success: {
      created: 'Driver created successfully.',
      updated: 'Driver updated successfully.',
      deleted: 'Driver deleted successfully.',
      linked: 'Account link updated successfully.'
    },
    errors: {
      invalidUserId: 'User ID must be a number.',
      required: 'Required',
      loadFailed: 'Unable to load drivers.',
      saveFailed: 'Unable to save driver.',
      deleteFailed: 'Unable to delete driver.',
      linkFailed: 'Unable to update account link.'
    },
    loading: 'Loading drivers...',
    noData: 'No drivers found',
    showing: 'Showing: {count}'
  },
  attendance: {
    title: 'Attendance Records',
    home: 'Home',
    createRecord: 'Create Attendance',
    editRecord: 'Edit Attendance',
    filters: {
      driver: 'Driver ID', status: 'Status', fromDate: 'From Date',
      toDate: 'To Date', allStatuses: 'All Statuses'
    },
    columns: {
      id: 'ID', date: 'Work Date', driver: 'Driver ID', status: 'Status',
      checkIn: 'Check In', checkOut: 'Check Out', totalHours: 'Total Hours',
      overtimeHours: 'Overtime Hours', tripCount: 'Trip Count', source: 'Source',
      note: 'Note', approvedBy: 'Approved By', actions: 'Actions'
    },
    form: {
      driver: 'Driver ID', workDate: 'Work Date', status: 'Status',
      checkInSource: 'Check In Source', checkIn: 'Check In', checkOut: 'Check Out',
      totalHours: 'Total Hours', overtimeHours: 'Overtime Hours',
      tripCount: 'Trip Count', approvedBy: 'Approved By', note: 'Note'
    },
    confirmDelete: 'Delete attendance record #{id}?',
    success: {
      created: 'Attendance created successfully.',
      updated: 'Attendance updated successfully.',
      deleted: 'Attendance deleted successfully.'
    },
    errors: {
      driverRequired: 'Driver ID is required.',
      workDateRequired: 'Work date is required.',
      invalidStatus: 'Invalid status.',
      nonNegativeHours: 'Hours must be non-negative.',
      nonNegativeOvertime: 'Overtime hours must be non-negative.',
      nonNegativeTrips: 'Trip count must be non-negative.',
      invalidApprover: 'Approved by must be a positive number.',
      loadFailed: 'Unable to load attendance records.',
      saveFailed: 'Unable to save attendance.',
      deleteFailed: 'Unable to delete attendance.'
    },
    loading: 'Loading attendance records...',
    noData: 'No attendance records found',
    showing: 'Showing: {count}'
  },
  trainingCourses: {
    title: 'Training Courses',
    home: 'Home',
    createCourse: 'Create Course',
    editCourse: 'Edit Course',
    filters: {
      search: 'Search code, name, instructor',
      status: 'Status', mandatory: 'Mandatory',
      allStatuses: 'All Statuses', allMandatory: 'All'
    },
    columns: {
      id: 'ID', code: 'Code', name: 'Name', instructor: 'Instructor',
      maxScore: 'Max Score', passScore: 'Pass Score', mandatory: 'Mandatory',
      startDate: 'Start Date', endDate: 'End Date', status: 'Status',
      createdAt: 'Created At', actions: 'Actions'
    },
    form: {
      courseCode: 'Course Code', courseName: 'Course Name', instructor: 'Instructor',
      status: 'Status', maxScore: 'Max Score', passScore: 'Pass Score',
      startDate: 'Start Date', endDate: 'End Date', isMandatory: 'Mandatory course',
      description: 'Description'
    },
    confirmDelete: 'Delete training course {code}?',
    success: {
      created: 'Training course created successfully.',
      updated: 'Training course updated successfully.',
      deleted: 'Training course deleted successfully.'
    },
    errors: {
      courseCodeRequired: 'Course code is required.',
      courseNameRequired: 'Course name is required.',
      invalidMaxScore: 'Max score must be greater than 0.',
      invalidPassScore: 'Pass score must be greater than or equal to 0.',
      passScoreTooHigh: 'Pass score must be less than or equal to max score.',
      invalidDateRange: 'End date must be greater than or equal to start date.',
      invalidStatus: 'Invalid status.',
      loadFailed: 'Unable to load training courses.',
      saveFailed: 'Unable to save training course.',
      deleteFailed: 'Unable to delete training course.'
    },
    loading: 'Loading training courses...',
    noData: 'No training courses found',
    showing: 'Showing: {count}'
  },
  trainingResults: {
    title: 'Training Results',
    home: 'Home',
    createResult: 'Create Result',
    editResult: 'Edit Result',
    loadingCourses: 'Loading courses...',
    filters: {
      driver: 'Driver ID', course: 'Course', result: 'Result',
      allCourses: 'All courses', allResults: 'All'
    },
    columns: {
      id: 'ID', driver: 'Driver ID', course: 'Course ID', attempt: 'Attempt',
      score: 'Score', result: 'Result', completedAt: 'Completed At',
      certificateNumber: 'Certificate Number', createdAt: 'Created At', actions: 'Actions'
    },
    form: {
      driver: 'Driver ID', course: 'Course', attempt: 'Attempt', score: 'Score',
      completedAt: 'Completed At', certificateNumber: 'Certificate Number',
      selectCourse: 'Select course'
    },
    confirmDelete: 'Delete training result #{id}?',
    success: {
      created: 'Training result created successfully.',
      updated: 'Training result updated successfully.',
      deleted: 'Training result deleted successfully.'
    },
    errors: {
      invalidDriver: 'Driver ID must be a positive integer.',
      courseRequired: 'Course is required.',
      invalidAttempt: 'Attempt must be greater than 0.',
      invalidScore: 'Score must be greater than or equal to 0.',
      certificateTooLong: 'Certificate number must be at most 50 characters.',
      loadFailed: 'Unable to load training results.',
      saveFailed: 'Unable to save training result.',
      deleteFailed: 'Unable to delete training result.'
    },
    loading: 'Loading training results...',
    noData: 'No training results found',
    showing: 'Showing: {count}'
  },
  evaluations: {
    title: 'Driver Evaluations',
    home: 'Home',
    createEvaluation: 'Create Evaluation',
    editEvaluation: 'Edit Evaluation',
    filters: {
      driver: 'Driver ID', month: 'Month', year: 'Year', grade: 'Grade',
      allMonths: 'All months', allGrades: 'All'
    },
    columns: {
      id: 'ID', driver: 'Driver ID', month: 'Month', year: 'Year',
      kpiScore: 'KPI Score', customerRating: 'Customer Rating', safetyScore: 'Safety Score',
      grade: 'Grade', acknowledged: 'Acknowledged', evaluator: 'Evaluator ID',
      createdAt: 'Created At', updatedAt: 'Updated At', actions: 'Actions'
    },
    form: {
      driver: 'Driver ID', month: 'Evaluation Month', year: 'Evaluation Year',
      kpiScore: 'KPI Score', customerRating: 'Customer Rating', safetyScore: 'Safety Score',
      grade: 'Overall Grade', managerNote: 'Manager Note', evaluator: 'Evaluator ID',
      isAcknowledged: 'Acknowledged', acknowledgedAt: 'Acknowledged At',
      selectMonth: 'Select month', noGrade: 'No grade'
    },
    confirmDelete: 'Delete driver evaluation #{id}?',
    success: {
      created: 'Driver evaluation created successfully.',
      updated: 'Driver evaluation updated successfully.',
      deleted: 'Driver evaluation deleted successfully.'
    },
    errors: {
      invalidDriver: 'Driver ID must be a positive integer.',
      invalidMonth: 'Evaluation month must be between 1 and 12.',
      invalidYear: 'Evaluation year must be greater than or equal to 2020.',
      invalidKpi: 'KPI score must be between 0 and 100.',
      invalidRating: 'Customer rating must be between 0 and 5.',
      invalidSafety: 'Safety score must be between 0 and 100.',
      invalidGrade: 'Invalid grade.',
      invalidEvaluator: 'Evaluator ID must be a positive integer.',
      loadFailed: 'Unable to load driver evaluations.',
      saveFailed: 'Unable to save driver evaluation.',
      deleteFailed: 'Unable to delete driver evaluation.'
    },
    loading: 'Loading driver evaluations...',
    noData: 'No driver evaluations found',
    showing: 'Showing: {count}'
  },
  leave: {
    title: 'Leave Requests',
    home: 'Home',
    createRequest: 'Create Leave Request',
    editRequest: 'Edit Leave Request',
    approve: 'Approve',
    reject: 'Reject',
    filters: {
      driver: 'Driver ID', status: 'Status', leaveType: 'Leave Type',
      fromDate: 'From Date', toDate: 'To Date', allStatuses: 'All Statuses',
      allTypes: 'All Leave Types'
    },
    columns: {
      id: 'ID', driver: 'Driver ID', leaveType: 'Leave Type', startDate: 'Start Date',
      endDate: 'End Date', leaveDays: 'Leave Days', reason: 'Reason', status: 'Status',
      approvedBy: 'Approved By', approvedAt: 'Approved At',
      rejectedReason: 'Rejected Reason', createdAt: 'Created At', updatedAt: 'Updated At',
      actions: 'Actions'
    },
    form: {
      driver: 'Driver ID', leaveType: 'Leave Type', startDate: 'Start Date',
      endDate: 'End Date', reason: 'Reason', status: 'Status'
    },
    confirmDelete: 'Delete leave request #{id}?',
    confirmApprove: 'Approve leave request #{id}?',
    prompts: { approveNote: 'Approval note (optional)', rejectReason: 'Rejection reason' },
    success: {
      created: 'Leave request created successfully.',
      updated: 'Leave request updated successfully.',
      deleted: 'Leave request deleted successfully.',
      approved: 'Leave request approved successfully.',
      rejected: 'Leave request rejected successfully.'
    },
    errors: {
      invalidDriver: 'Driver ID must be a positive integer.',
      invalidLeaveType: 'Invalid leave type.',
      startDateRequired: 'Start date is required.',
      endDateRequired: 'End date is required.',
      invalidDateRange: 'End date must be greater than or equal to start date.',
      invalidStatus: 'Invalid status.',
      rejectReasonRequired: 'Rejection reason is required.',
      rejectReasonTooLong: 'Rejection reason must be at most 500 characters.',
      loadFailed: 'Unable to load leave requests.',
      saveFailed: 'Unable to save leave request.',
      deleteFailed: 'Unable to delete leave request.',
      approveFailed: 'Unable to approve leave request.',
      rejectFailed: 'Unable to reject leave request.'
    },
    loading: 'Loading leave requests...',
    noData: 'No leave requests found',
    showing: 'Showing: {count}'
  },
  driverDetail: {
    title: 'Driver Details',
    backToDrivers: 'Back to Drivers',
    loading: 'Loading driver details...',
    expiringSoon: 'Expiring soon',
    sections: { profile: 'Profile', licenses: 'Licenses', healthRecords: 'Health Records', contracts: 'Contracts', account: 'System Account' },
    actions: {
      linkAccount: 'Link Account', unlinkAccount: 'Unlink Account',
      addLicense: 'Add License', editLicense: 'Edit', deleteLicense: 'Delete',
      addHealth: 'Add Health Record', editHealth: 'Edit', deleteHealth: 'Delete',
      addContract: 'Add Contract', editContract: 'Edit', deleteContract: 'Delete'
    },
    fields: {
      driverCode: 'Driver Code', fullName: 'Full Name', phone: 'Phone', email: 'Email',
      citizenId: 'Citizen ID', gender: 'Gender', dateOfBirth: 'Date of Birth',
      address: 'Address', status: 'Status', hireDate: 'Hire Date',
      emergencyContact: 'Emergency Contact', account: 'Linked Account'
    },
    columns: {
      number: 'No.', licenseNumber: 'License Number', licenseClass: 'Class',
      issueDate: 'Issue Date', expiryDate: 'Expiry Date', issuingAuthority: 'Issuing Authority',
      status: 'Status', actions: 'Actions', healthCode: 'Certificate Code',
      hospital: 'Hospital', doctor: 'Doctor', result: 'Result',
      contractCode: 'Contract Code', contractType: 'Type', position: 'Position',
      baseSalary: 'Base Salary', startDate: 'Start Date', endDate: 'End Date'
    },
    linkModal: {
      title: 'Link Account', searchLabel: 'Search by username or email',
      searchPlaceholder: 'Enter a keyword...', loading: 'Loading users...', noResults: 'No users found'
    },
    licenseForm: {
      addTitle: 'Add License', editTitle: 'Update License', licenseNumber: 'License Number',
      licenseClass: 'License Class', issueDate: 'Issue Date', expiryDate: 'Expiry Date',
      issuingAuthority: 'Issuing Authority', status: 'Status'
    },
    healthForm: {
      addTitle: 'Add Health Record', editTitle: 'Update Health Record',
      certificateCode: 'Certificate Code', hospital: 'Hospital', doctor: 'Doctor',
      result: 'Result', issueDate: 'Issue Date', expiryDate: 'Expiry Date', note: 'Note'
    },
    contractForm: {
      addTitle: 'Add Contract', editTitle: 'Update Contract', contractCode: 'Contract Code',
      contractType: 'Contract Type', position: 'Position', baseSalary: 'Base Salary',
      startDate: 'Start Date', endDate: 'End Date', probationEndDate: 'Probation End Date',
      signedAt: 'Signed At', status: 'Status'
    },
    confirm: {
      unlinkAccount: 'Unlink this account?',
      deleteLicense: 'Delete license {value}?',
      deleteHealth: 'Delete health record {value}?',
      deleteContract: 'Delete contract {value}?'
    },
    success: {
      linked: 'Account linked successfully.', unlinked: 'Account unlinked successfully.',
      licenseCreated: 'License added successfully.', licenseUpdated: 'License updated successfully.', licenseDeleted: 'License deleted successfully.',
      healthCreated: 'Health record added successfully.', healthUpdated: 'Health record updated successfully.', healthDeleted: 'Health record deleted successfully.',
      contractCreated: 'Contract added successfully.', contractUpdated: 'Contract updated successfully.', contractDeleted: 'Contract deleted successfully.'
    },
    errors: { required: 'Required', notFound: 'Driver not found' },
    noData: { account: 'No account linked', licenses: 'No licenses', health: 'No health records', contracts: 'No contracts' }
  },
  payrollPeriods: {
    title: 'Payroll Periods', home: 'Home', createPeriod: 'Create Period', editPeriod: 'Edit Period',
    closePeriod: 'Close', generatePayroll: 'Generate Payroll', viewSummary: 'View Summary', openSummary: 'Open Summary',
    filters: { month: 'Month', year: 'Year', allStatuses: 'All Statuses' },
    columns: { period: 'Month/Year', startDate: 'Start Date', endDate: 'End Date', status: 'Status', totalDriversPaid: 'Total Drivers Paid', closedAt: 'Closed At', closedBy: 'Closed By', actions: 'Actions' },
    form: { month: 'Month', year: 'Year', startDate: 'Start Date', endDate: 'End Date', status: 'Status' },
    summaryModal: { title: 'Payroll Summary', period: 'Period', driverCode: 'Driver Code', fullName: 'Full Name', baseSalary: 'Base Salary', overtimePay: 'Overtime Pay', penaltyTotal: 'Penalty Total', insurance: 'Insurance', grossSalary: 'Gross Salary', netSalary: 'Net Salary', status: 'Status', loading: 'Loading summary...', noData: 'No summary data' },
    confirm: { delete: 'Delete payroll period {period}?', close: 'Close payroll period {period}?', generate: 'Generate payroll for {period}?' },
    success: { created: 'Period created successfully.', updated: 'Period updated successfully.', deleted: 'Period deleted successfully.', closed: 'Period closed successfully.', generated: 'Payroll generated successfully.' },
    errors: { invalidMonth: 'Month must be between 1 and 12.', invalidYear: 'Year must be greater than or equal to 2020.', startDateRequired: 'Start date is required.', endDateRequired: 'End date is required.', invalidDateRange: 'End date must be greater than start date.', invalidStatus: 'Invalid status.' },
    loading: 'Loading payroll periods...', noData: 'No payroll periods found', showing: 'Showing: {count}'
  },
  payrollSummary: {
    title: 'Payroll Summary', backToPeriods: 'Back to Periods', period: 'Period', refresh: 'Refresh Summary', refreshing: 'Refreshing...', generatePayroll: 'Generate Payroll', generating: 'Generating...',
    periodFields: { monthYear: 'Month/Year', startDate: 'Start Date', endDate: 'End Date', status: 'Status', totalDriversPaid: 'Total Drivers Paid', closedAt: 'Closed At', closedBy: 'Closed By' },
    sections: { records: 'Payroll Records' },
    columns: { driverCode: 'Driver Code', fullName: 'Full Name', baseSalary: 'Base Salary', overtimePay: 'Overtime Pay', allowanceTotal: 'Allowance Total', bonusTotal: 'Bonus Total', penaltyTotal: 'Penalty Total', insuranceAmount: 'Insurance Amount', taxAmount: 'Tax Amount', grossSalary: 'Gross Salary', netSalary: 'Net Salary', payrollStatus: 'Payroll Status', approvedAt: 'Approved At', approvedBy: 'Approved By', id: 'ID', driverId: 'Driver ID', status: 'Status', paidAt: 'Paid At', actions: 'Actions', openDetail: 'Open Detail' },
    confirm: { generate: 'Generate payroll for {period}?' },
    success: { refreshed: 'Summary refreshed successfully.', generated: 'Payroll generated successfully.' },
    loading: { page: 'Loading payroll summary...', summary: 'Loading summary...', generating: 'Generating payroll...', records: 'Loading payroll records...' },
    noSummaryData: 'No payroll summary data.', noRecords: 'No payroll records.'
  },
  payrollDetail: {
    title: 'Payroll Detail', back: 'Back', payrollNumber: 'Payroll #{id}',
    sections: { items: 'Payroll Items', audit: 'Audit' },
    actions: { approve: 'Approve', reject: 'Reject', markPaid: 'Mark Paid' },
    fields: { id: 'ID', driverId: 'Driver ID', periodId: 'Period ID', status: 'Status', baseSalary: 'Base Salary', tripCount: 'Trip Count', overtimePay: 'Overtime Pay', allowanceTotal: 'Allowance Total', bonusTotal: 'Bonus Total', penaltyTotal: 'Penalty Total', insuranceAmount: 'Insurance Amount', taxAmount: 'Tax Amount', grossSalary: 'Gross Salary', netSalary: 'Net Salary', approvedBy: 'Approved By', approvedAt: 'Approved At', paidAt: 'Paid At', createdAt: 'Created At', updatedAt: 'Updated At' },
    columns: { itemType: 'Item Type', description: 'Description', amount: 'Amount', deduction: 'Deduction', createdAt: 'Created At', action: 'Action', oldNet: 'Old Net', newNet: 'New Net', changedBy: 'Changed By', note: 'Note' },
    prompts: { approveNote: 'Approve note (optional):', rejectReason: 'Reject reason (optional):', paidDate: 'Paid at (optional, YYYY-MM-DD or ISO):' },
    success: { approved: 'Payroll approved successfully.', rejected: 'Payroll rejected successfully.', paid: 'Payroll marked as paid successfully.' },
    loading: 'Loading payroll detail...', noItems: 'No payroll items.', noAudit: 'No audit records.'
  },
  violations: {
    title: 'Violations', home: 'Home', createViolation: 'Create Violation', editViolation: 'Edit Violation', resolve: 'Resolve', appeal: 'Appeal',
    filters: { driverId: 'Driver ID', fromDate: 'From Date', toDate: 'To Date', allStatuses: 'All Statuses', allLevels: 'All Levels', allAppealed: 'All Appeal States', appealed: 'Appealed', notAppealed: 'Not Appealed' },
    columns: { id: 'ID', driverId: 'Driver ID', code: 'Code', date: 'Date', content: 'Content', level: 'Level', penaltyAmount: 'Penalty Amount', action: 'Action', status: 'Status', appealed: 'Appealed', resolvedAt: 'Resolved At', createdBy: 'Created By', actions: 'Actions' },
    form: { driverId: 'Driver ID', code: 'Violation Code', date: 'Violation Date', penaltyAmount: 'Penalty Amount', level: 'Level', status: 'Status', content: 'Content', action: 'Action', appealed: 'Appealed' },
    confirm: { delete: 'Delete violation #{id}?' },
    prompts: { appealNote: 'Appeal action/note optional:', resolveNote: 'Resolve action/note optional:', resolvedAt: 'Resolved at optional (YYYY-MM-DD):' },
    success: { created: 'Violation created successfully.', updated: 'Violation updated successfully.', deleted: 'Violation deleted successfully.', appealed: 'Violation appealed successfully.', resolved: 'Violation resolved successfully.' },
    errors: { invalidDriver: 'Driver ID must be a positive integer.', dateRequired: 'Violation date is required.', contentRequired: 'Content is required.', invalidLevel: 'Invalid level.', invalidPenalty: 'Penalty amount must be greater than or equal to 0.', invalidStatus: 'Invalid status.' },
    loading: 'Loading violations...', noData: 'No violations found', showing: 'Showing: {count}'
  },
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Monthly operational overview',
    filters: {
      year: 'Year',
      month: 'Month'
    },
    loading: 'Loading dashboard...',
    refreshing: 'Refreshing...',
    success: {
      refreshed: 'Dashboard refreshed successfully.'
    },
    kpi: {
      totalDrivers: 'Total Drivers',
      attendanceRecords: 'Attendance Records',
      paidPayroll: 'Paid Payroll Total',
      pendingPayrolls: 'Pending Payrolls',
      pendingLeave: 'Pending Leave Requests',
      openViolations: 'Open Violations',
      trainingPassRate: 'Training Pass Rate',
      averageKpiScore: 'Average KPI Score'
    },
    sections: {
      drivers: 'Drivers',
      attendance: 'Attendance',
      payroll: 'Payroll',
      violations: 'Violations',
      training: 'Training',
      evaluations: 'Evaluations',
      leave: 'Leave'
    },
    metrics: {
      active: 'Active',
      probation: 'Probation',
      suspended: 'Suspended',
      terminated: 'Terminated',
      present: 'Present',
      absent: 'Absent',
      leave: 'Leave',
      holiday: 'Holiday',
      halfDay: 'Half Day',
      overtimeHours: 'Overtime Hours',
      tripCount: 'Trip Count',
      draft: 'Draft',
      pending: 'Pending',
      approved: 'Approved',
      paid: 'Paid',
      rejected: 'Rejected',
      grossSalary: 'Gross Salary',
      netSalary: 'Net Salary',
      open: 'Open',
      resolved: 'Resolved',
      appealed: 'Appealed',
      dismissed: 'Dismissed',
      penaltyAmount: 'Penalty Amount',
      coursesTotal: 'Courses Total',
      scheduledCourses: 'Scheduled Courses',
      ongoingCourses: 'Ongoing Courses',
      completedCourses: 'Completed Courses',
      cancelledCourses: 'Cancelled Courses',
      resultsPending: 'Results Pending',
      pass: 'Pass',
      fail: 'Fail',
      passRate: 'Pass Rate',
      averageKpiScore: 'Average KPI Score',
      averageCustomerRating: 'Average Customer Rating',
      averageSafetyScore: 'Average Safety Score',
      grade: 'Grade {grade}',
      cancelled: 'Cancelled',
      leaveDaysTotal: 'Leave Days Total'
    },
    errors: {
      invalidYear: 'Year must be an integer greater than or equal to 2020.',
      invalidMonth: 'Month must be between 1 and 12.',
      loadFailed: 'Unable to load dashboard.'
    }
  },
  reports: {
    title: 'Reports',
    subtitle: 'View operational reports',
    reportType: 'Report Type',
    generate: 'Generate',
    generating: 'Generating...',
    reset: 'Reset',
    exportExcel: 'Export Excel',
    exportPdf: 'Export PDF',
    exportingExcel: 'Exporting Excel...',
    exportingPdf: 'Exporting PDF...',
    rowsPerPage: 'Rows Per Page',
    types: {
      attendance: 'Attendance',
      payroll: 'Payroll',
      leave: 'Leave Requests',
      violations: 'Violations',
      trainingResults: 'Training Results'
    },
    filters: {
      all: 'All',
      fromDate: 'From Date',
      toDate: 'To Date',
      driverId: 'Driver ID',
      status: 'Status',
      year: 'Year',
      month: 'Month',
      periodId: 'Period ID',
      leaveType: 'Leave Type',
      level: 'Level',
      courseId: 'Course ID',
      result: 'Result'
    },
    summary: {
      totalRecords: 'Total Records',
      present: 'Present',
      absent: 'Absent',
      overtimeHours: 'Overtime Hours',
      tripCount: 'Trip Count',
      grossSalaryTotal: 'Gross Salary Total',
      netSalaryTotal: 'Net Salary Total',
      paidNetSalaryTotal: 'Paid Net Salary Total',
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
      leaveDaysTotal: 'Leave Days Total',
      open: 'Open',
      resolved: 'Resolved',
      appealed: 'Appealed',
      dismissed: 'Dismissed',
      penaltyAmountTotal: 'Penalty Amount Total',
      pass: 'Pass',
      fail: 'Fail',
      passRate: 'Pass Rate'
    },
    columns: {
      id: 'ID',
      driverId: 'Driver ID',
      workDate: 'Work Date',
      status: 'Status',
      checkIn: 'Check In',
      checkOut: 'Check Out',
      totalHours: 'Total Hours',
      overtimeHours: 'Overtime Hours',
      tripCount: 'Trip Count',
      source: 'Source',
      note: 'Note',
      periodId: 'Period ID',
      grossSalary: 'Gross Salary',
      netSalary: 'Net Salary',
      approvedAt: 'Approved At',
      paidAt: 'Paid At',
      leaveType: 'Leave Type',
      startDate: 'Start Date',
      endDate: 'End Date',
      leaveDays: 'Leave Days',
      reason: 'Reason',
      approvedBy: 'Approved By',
      rejectedReason: 'Rejected Reason',
      code: 'Code',
      date: 'Date',
      content: 'Content',
      level: 'Level',
      penaltyAmount: 'Penalty Amount',
      appealed: 'Appealed',
      resolvedAt: 'Resolved At',
      courseId: 'Course ID',
      attempt: 'Attempt',
      score: 'Score',
      result: 'Result',
      completedAt: 'Completed At',
      certificateNumber: 'Certificate Number',
      createdAt: 'Created At'
    },
    validation: {
      invalidDateRange: 'To Date must be greater than or equal to From Date.',
      invalidYear: 'Year must be an integer greater than or equal to 2020.',
      invalidMonth: 'Month must be between 1 and 12.',
      positiveInteger: '{field} must be a positive integer.',
      invalidLimit: 'Limit must be 10, 25, 50, or 100.'
    },
    success: {
      excelExported: 'Excel exported successfully.',
      pdfExported: 'PDF exported successfully.'
    },
    selectAndGenerate: 'Select filters and generate a report.',
    loading: 'Loading report...',
    noAvailable: 'No reports available for your permissions.',
    noData: 'No report data'
  },
  schedule: {
    title: 'Schedule',
    subtitle: 'Manage work shifts and driver assignments',
    tabs: {
      workShifts: 'Work Shifts',
      assignments: 'Driver Assignments'
    },
    filters: {
      searchWorkShifts: 'Search shift code or name',
      allActiveStates: 'All active states',
      allDrivers: 'All drivers',
      allShifts: 'All shifts',
      allStatuses: 'All statuses',
      allTypes: 'All types'
    },
    columns: {
      shiftCode: 'Shift Code',
      shiftName: 'Shift Name',
      defaultStart: 'Default Start',
      defaultEnd: 'Default End',
      active: 'Active',
      description: 'Description',
      driver: 'Driver',
      shift: 'Shift',
      start: 'Start',
      end: 'End',
      type: 'Type',
      status: 'Status',
      location: 'Location',
      actions: 'Actions'
    },
    actions: {
      createWorkShift: 'Create Work Shift',
      createAssignment: 'Create Assignment'
    },
    workShifts: {
      createTitle: 'Create Work Shift',
      editTitle: 'Edit Work Shift'
    },
    assignments: {
      createTitle: 'Create Driver Assignment',
      editTitle: 'Edit Driver Assignment'
    },
    form: {
      shiftCode: 'Shift Code',
      shiftName: 'Shift Name',
      defaultStartTime: 'Default Start Time',
      defaultEndTime: 'Default End Time',
      description: 'Description',
      isActive: 'Active',
      driver: 'Driver',
      selectDriver: 'Select driver',
      shift: 'Work Shift',
      selectShift: 'Select shift',
      startDateTime: 'Start Date/Time',
      endDateTime: 'End Date/Time',
      assignmentType: 'Assignment Type',
      status: 'Status',
      location: 'Location',
      taskDescription: 'Task Description',
      notes: 'Notes'
    },
    confirm: {
      deleteWorkShift: 'Delete work shift {code}?',
      deleteAssignment: 'Delete assignment #{id}?'
    },
    success: {
      workShiftCreated: 'Work shift created successfully.',
      workShiftUpdated: 'Work shift updated successfully.',
      workShiftDeleted: 'Work shift deleted successfully.',
      assignmentCreated: 'Driver assignment created successfully.',
      assignmentUpdated: 'Driver assignment updated successfully.',
      assignmentDeleted: 'Driver assignment deleted successfully.'
    },
    errors: {
      shiftCodeRequired: 'Shift code is required.',
      shiftCodeTooLong: 'Shift code must be at most 30 characters.',
      shiftNameRequired: 'Shift name is required.',
      shiftNameTooLong: 'Shift name must be at most 100 characters.',
      startTimeRequired: 'Default start time is required.',
      endTimeRequired: 'Default end time is required.',
      descriptionTooLong: 'Description must be at most 500 characters.',
      driverRequired: 'Driver is required.',
      shiftRequired: 'Work shift is required.',
      startDateTimeRequired: 'Start date/time is required.',
      endDateTimeRequired: 'End date/time is required.',
      assignmentTypeInvalid: 'Assignment type is invalid.',
      assignmentStatusInvalid: 'Assignment status is invalid.',
      assignmentTimeInvalid: 'Start date/time must be before end date/time.',
      locationTooLong: 'Location must be at most 255 characters.',
      taskTooLong: 'Task description must be at most 500 characters.',
      notesTooLong: 'Notes must be at most 500 characters.'
    },
    loading: {
      workShifts: 'Loading work shifts...',
      assignments: 'Loading driver assignments...'
    },
    noData: {
      workShifts: 'No work shifts found',
      assignments: 'No driver assignments found'
    },
    managementProfileUpdates: {
    title: 'Profile Update Requests',
    subtitle: 'Manage driver profile update requests',
    filters: {
      status: 'Status',
      allStatuses: 'All Statuses',
      dateFrom: 'Date From',
      dateTo: 'Date To',
      searchPlaceholder: 'Search...'
    },
    columns: {
      requestId: 'Request ID',
      driver: 'Driver',
      driverCode: 'Driver Code',
      submittedAt: 'Submitted At',
      status: 'Status',
      updatedAt: 'Updated At',
      actions: 'Actions'
    },
    actions: {
      viewDetail: 'View Detail',
      approve: 'Approve',
      reject: 'Reject'
    },
    detail: {
      title: 'Profile Update Request Details',
      driverInformation: 'Driver Information',
      currentValues: 'Current Values',
      requestedChanges: 'Requested Changes',
      responseNote: 'Response Note',
      submittedTime: 'Submitted Time',
      respondedTime: 'Responded Time',
      status: 'Status',
      old: 'Old',
      new: 'New'
    },
    approveModal: {
      title: 'Approve Request',
      confirmMessage: 'Are you sure you want to approve this profile update request?',
      responseNote: 'Response Note (Optional)',
      responseNotePlaceholder: 'Add any notes for the driver...',
      cancel: 'Cancel',
      submit: 'Approve',
      submitting: 'Approving...'
    },
    rejectModal: {
      title: 'Reject Request',
      reason: 'Reason for rejection',
      reasonPlaceholder: 'Please provide a reason for rejecting this request...',
      reasonRequired: 'Reason is required',
      cancel: 'Cancel',
      submit: 'Reject',
      submitting: 'Rejecting...'
    },
    staleDataAlert: {
      title: 'Stale Data Detected',
      message: 'Driver information has changed since this request was created. Please review the latest data before making a decision.',
      ok: 'I understand'
    },
    success: {
      approved: 'Request approved successfully.',
      rejected: 'Request rejected successfully.'
    },
    errors: {
      notFound: 'Request not found.',
      notPending: 'Request is no longer pending.',
      staleData: 'Stale data detected. Please review again.',
      approveFailed: 'Failed to approve request.',
      rejectFailed: 'Failed to reject request.',
      validationFailed: 'Validation failed.'
    }
  },
  pagination: {
      showing: 'Showing {start}-{end} of {total}'
    }
  },
  driverPortal: {
    title: 'My Driver Portal',
    subtitle: 'View your personal driving and employment records',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    profile: 'Profile',
    license: 'License',
    noActiveLicense: 'No active license information.',
    tabs: {
      attendance: 'Attendance',
      payroll: 'Payroll',
      leaveRequests: 'Leave Requests',
      trainingResults: 'Training Results',
      violations: 'Violations',
      schedule: 'My Schedule',
      profileUpdates: 'Profile Update'
    },
    summary: {
      attendanceRecords: 'Attendance Records',
      leaveRequests: 'Leave Requests',
      trainingResults: 'Training Results',
      violations: 'Violations',
      scheduleAssignments: 'Schedule Assignments',
      latestNetSalary: 'Latest Net Salary'
    },
    fields: {
      fullName: 'Full Name',
      driverCode: 'Driver Code',
      status: 'Status',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      emergencyContact: 'Emergency Contact',
      emergencyPhone: 'Emergency Phone',
      citizenId: 'Citizen ID',
      licenseNumber: 'License Number',
      class: 'Class',
      issueDate: 'Issue Date',
      expiryDate: 'Expiry Date',
      authority: 'Authority'
    },
    filters: {
      year: 'Year',
      courseId: 'Course ID',
      allStatuses: 'All Statuses',
      allMonths: 'All Months',
      allLeaveTypes: 'All Leave Types',
      allResults: 'All Results',
      allLevels: 'All Levels'
    },
    columns: {
      workDate: 'Work Date',
      status: 'Status',
      checkIn: 'Check In',
      checkOut: 'Check Out',
      totalHours: 'Total Hours',
      overtimeHours: 'Overtime Hours',
      tripCount: 'Trip Count',
      note: 'Note',
      period: 'Period',
      grossSalary: 'Gross Salary',
      netSalary: 'Net Salary',
      paidAt: 'Paid At',
      leaveType: 'Leave Type',
      startDate: 'Start Date',
      endDate: 'End Date',
      leaveDays: 'Leave Days',
      reason: 'Reason',
      rejectedReason: 'Rejected Reason',
      createdAt: 'Created At',
      courseCode: 'Course Code',
      courseName: 'Course Name',
      score: 'Score',
      result: 'Result',
      completedAt: 'Completed At',
      date: 'Date',
      description: 'Description',
      level: 'Level',
      penaltyAmount: 'Penalty Amount',
      actions: 'Actions'
    },
    leaveActions: {
      edit: 'Edit',
      cancel: 'Cancel request',
      confirmCancel: 'Cancel this leave request?'
    },
    payrollActions: {
      viewDetails: 'View Details',
      downloadPayslip: 'Download Payslip',
      downloadingPayslip: 'Downloading...'
    },
    violationActions: {
      appeal: 'Appeal'
    },
    leaveModal: {
      title: 'Create Leave Request',
      editTitle: 'Edit Leave Request',
      leaveType: 'Leave Type',
      startDate: 'Start Date',
      endDate: 'End Date',
      reason: 'Reason',
      submit: 'Submit Request',
      submitting: 'Submitting...',
      update: 'Update Request',
      updating: 'Updating...'
    },
    appealModal: {
      title: 'Appeal Violation',
      subtitle: 'Violation #{id}',
      reason: 'Appeal reason',
      reasonPlaceholder: 'Describe why you want to appeal this violation...',
      submit: 'Submit Appeal',
      submitting: 'Submitting...',
      characterCount: '{count}/{max} characters'
    },
    payrollDetail: {
      title: 'Payroll Details',
      loading: 'Loading payroll details...',
      items: 'Payroll Items',
      noItems: 'No payroll items.',
      sections: {
        summary: 'Summary',
        amounts: 'Amounts'
      },
      fields: {
        period: 'Period',
        status: 'Status',
        baseSalary: 'Base Salary',
        tripCount: 'Trip Count',
        overtimePay: 'Overtime Pay',
        allowances: 'Allowances',
        bonuses: 'Bonuses',
        penalties: 'Penalties',
        insurance: 'Insurance',
        tax: 'Tax',
        grossSalary: 'Gross Salary',
        netSalary: 'Net Salary',
        paidDate: 'Paid Date'
      },
      columns: {
        itemType: 'Item Type',
        description: 'Description',
        quantity: 'Quantity',
        rate: 'Rate',
        amount: 'Amount',
        deduction: 'Deduction'
      }
    },
    schedule: {
      viewDetails: 'View Details',
      detailTitle: 'Schedule Details',
      loading: 'Loading your schedule...',
      loadingDetail: 'Loading schedule details...',
      noData: 'No schedule assignments found.',
      filters: {
        dateFrom: 'Date From',
        dateTo: 'Date To',
        status: 'Status',
        allStatuses: 'All Statuses'
      },
      columns: {
        shift: 'Shift',
        start: 'Start',
        end: 'End',
        assignmentType: 'Assignment Type',
        status: 'Status',
        location: 'Location',
        task: 'Task'
      },
      sections: {
        shift: 'Shift',
        assignment: 'Assignment'
      },
      fields: {
        shiftCode: 'Shift Code',
        shiftName: 'Shift Name',
        defaultStartTime: 'Default Start Time',
        defaultEndTime: 'Default End Time',
        start: 'Start',
        end: 'End',
        assignmentType: 'Assignment Type',
        status: 'Status',
        location: 'Location',
        taskDescription: 'Task Description',
        notes: 'Notes',
        createdAt: 'Created At',
        updatedAt: 'Updated At'
      }
    },
    profileUpdates: {
      noChangesDetected: 'No changes detected. Requested values are identical to current values.',
      pendingExists: 'You already have a pending request.',
      submitting: 'Submitting...',
      submit: 'Submit Request',
      cancelling: 'Cancelling...',
      cancel: 'Cancel Request',
      viewDetails: 'View Details',
      detailTitle: 'Profile Update Request Details',
      currentValues: 'Current Values',
      requestedChanges: 'Requested Changes',
      responseNote: 'Response Note',
      successCreated: 'Profile update request submitted successfully.',
      successCancelled: 'Profile update request cancelled.',
      requestedAt: 'Requested At',
      requestedFields: 'Requested Fields',
      noData: 'No profile update requests found.'
    },
    loading: {
      profile: 'Loading your driver profile...',
      data: 'Loading data...'
    },
    success: {
      leaveCreated: 'Leave request created successfully.',
      leaveUpdated: 'Leave request updated successfully.',
      leaveCancelled: 'Leave request cancelled successfully.',
      violationAppealed: 'Violation appeal submitted successfully.'
    },
    errors: {
      profileNotLinked: 'Your account is not linked to a driver profile.',
      profileConflict: 'Your account is linked to multiple driver profiles. Please contact an administrator.',
      leaveOverlap: 'You already have a leave request in this date range.',
      loadFailed: 'Unable to load your information.',
      invalidDateRange: 'To Date must be greater than or equal to From Date.',
      invalidScheduleDateRange: 'Date To must be greater than or equal to Date From.',
      invalidYear: 'Year must be an integer greater than or equal to 2020.',
      invalidMonth: 'Month must be between 1 and 12.',
      invalidCourseId: 'Course ID must be a positive integer.',
      leaveTypeRequired: 'Leave type is required.',
      startDateRequired: 'Start date is required.',
      endDateRequired: 'End date is required.',
      invalidLeaveDateRange: 'End date must be greater than or equal to start date.',
      leaveNotPending: 'Only pending leave requests can be changed.',
      leaveNotFound: 'Leave request is no longer available.',
      noEditableFields: 'At least one editable field is required.',
      leaveUpdateFailed: 'Unable to update leave request.',
      leaveCancelFailed: 'Unable to cancel leave request.',
      payrollNotFound: 'Payroll is not available.',
      payrollLoadFailed: 'Unable to load payroll details.',
      payslipDownloadFailed: 'Unable to download payslip.',
      violationNotFound: 'Violation is no longer available.',
      violationNotAppealable: 'This violation cannot be appealed.',
      appealReasonRequired: 'Appeal reason is required.',
      appealReasonTooLong: 'Appeal reason must be at most {max} characters.',
      appealFailed: 'Unable to submit violation appeal.'
    }
  },
  errors: {
    somethingWentWrong: 'Something went wrong',
    networkError: 'Network error. Please try again.',
    notAuthenticated: 'Please sign in to continue.',
    permissionDenied: 'You do not have permission to perform this action.',
    leaveDateOverlap: 'You already have a leave request in this date range.',
    driverProfileNotFound: 'Your account is not linked to a driver profile.',
    driverProfileConflict: 'Your account is linked to multiple driver profiles. Please contact an administrator.',
    invalidReportQuery: 'The report filters are invalid.',
    reportExportTooLarge: 'The export is too large. Please narrow the filters.',
    reportExportFailed: 'Unable to export the report.',
    reportPdfExportFailed: 'Unable to export the PDF report.',
    myLeaveRequestNotFound: 'Leave request is no longer available.',
    myLeaveRequestNotPending: 'Only pending leave requests can be changed.',
    myLeaveRequestUpdateEmpty: 'At least one editable field is required.',
    updateMyLeaveRequestFailed: 'Unable to update leave request.',
    deleteMyLeaveRequestFailed: 'Unable to cancel leave request.',
    myPayrollNotFound: 'Payroll is not available.',
    getMyPayrollFailed: 'Unable to load payroll details.',
    getMyPayslipFailed: 'Unable to download payslip.',
    myViolationNotFound: 'Violation is no longer available.',
    myViolationNotAppealable: 'This violation cannot be appealed.',
    myViolationAppealReasonRequired: 'Appeal reason is required.',
    appealMyViolationFailed: 'Unable to submit violation appeal.',
    myAssignmentNotFound: 'Schedule assignment is no longer available.',
    myScheduleDateRangeInvalid: 'Schedule date range is invalid.',
    getMyScheduleFailed: 'Unable to load your schedule.',
    getMyAssignmentFailed: 'Unable to load schedule details.',
    workShiftNotFound: 'Work shift is no longer available.',
    workShiftCodeExists: 'Work shift code already exists.',
    workShiftInUse: 'Work shift is used by active assignments.',
    workShiftUpdateEmpty: 'At least one editable field is required.',
    createWorkShiftFailed: 'Unable to create work shift.',
    updateWorkShiftFailed: 'Unable to update work shift.',
    deleteWorkShiftFailed: 'Unable to delete work shift.',
    getWorkShiftsFailed: 'Unable to load work shifts.',
    getWorkShiftFailed: 'Unable to load work shift.',
    driverAssignmentNotFound: 'Driver assignment is no longer available.',
    driverAssignmentUpdateEmpty: 'At least one editable field is required.',
    driverAssignmentTimeInvalid: 'Start date/time must be before end date/time.',
    driverAssignmentOverlap: 'This assignment overlaps another assignment.',
    driverAssignmentLeaveConflict: 'Driver has approved leave during this assignment.',
    driverAssignmentStatusInvalid: 'Invalid assignment status transition.',
    driverAssignmentNotDeletable: 'Only scheduled or cancelled assignments can be deleted.',
    driverNotFound: 'Driver was not found.',
    driverNotAssignable: 'Driver is not assignable.',
    workShiftInactive: 'Work shift is inactive.',
    getDriverAssignmentsFailed: 'Unable to load driver assignments.',
    getDriverAssignmentFailed: 'Unable to load driver assignment.',
    createDriverAssignmentFailed: 'Unable to create driver assignment.',
    updateDriverAssignmentFailed: 'Unable to update driver assignment.',
    deleteDriverAssignmentFailed: 'Unable to delete driver assignment.'
  },
  pagination: {
    showing: 'Showing {start}-{end} of {total}'
  }
}

export default en
