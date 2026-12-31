import type { UserRole } from "@prisma/client";

export type NavIconKey =
  | "layout-dashboard"
  | "file-check"
  | "graduation-cap"
  | "award"
  | "radar"
  | "briefcase"
  | "alert-triangle"
  | "users"
  | "building"
  | "settings"
  | "book-open"
  | "calendar"
  | "clipboard-list"
  | "shield";

export interface PortalNavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  description: string;
  /** True when the route is implemented in the current release; false renders as a roadmap preview item */
  available: boolean;
  phaseTag?: string;
}

export interface PortalConfig {
  role: UserRole;
  portalTitle: string;
  portalSubtitle: string;
  basePath: string;
  items: PortalNavItem[];
}

export const PORTAL_CONFIGS: Record<UserRole, PortalConfig> = {
  STUDENT: {
    role: "STUDENT",
    portalTitle: "Cổng Sinh viên",
    portalSubtitle: "Hành chính một cửa, học vụ và hồ sơ năng lực số",
    basePath: "/student",
    items: [
      {
        label: "Tổng quan",
        href: "/student",
        icon: "layout-dashboard",
        description: "Tình trạng hồ sơ, tiến độ học tập và thông báo tổ chức",
        available: true,
      },
      {
        label: "Hành chính một cửa",
        href: "/student/requests",
        icon: "file-check",
        description: "Nộp đơn trực tuyến, theo dõi SLA và tải văn bản PDF/QR",
        available: false,
        phaseTag: "GĐ 3",
      },
      {
        label: "Kết quả học tập",
        href: "/student/academics",
        icon: "graduation-cap",
        description: "Bảng điểm học kỳ, GPA hệ 10/hệ 4 và tín chỉ tích lũy",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "NCKH & Thành tích",
        href: "/student/achievements",
        icon: "award",
        description: "Đề tài NCKH, giải thưởng, chứng chỉ và kinh nghiệm thực tập",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Biểu đồ năng lực số",
        href: "/student/competency",
        icon: "radar",
        description: "Radar 5 trục năng lực và Portfolio chia sẻ nhà tuyển dụng",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Cơ hội nghề nghiệp",
        href: "/student/opportunities",
        icon: "briefcase",
        description: "Thực tập và việc làm gợi ý theo độ phù hợp năng lực",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Cảnh báo học vụ",
        href: "/student/alerts",
        icon: "alert-triangle",
        description: "Nhắc nhở sớm về chuyên cần và kết quả học tập",
        available: false,
        phaseTag: "GĐ 5",
      },
    ],
  },
  ADVISOR: {
    role: "ADVISOR",
    portalTitle: "Cổng Cố vấn học tập",
    portalSubtitle: "Theo dõi lớp cố vấn, cảnh báo sớm và sơ duyệt hồ sơ",
    basePath: "/advisor",
    items: [
      {
        label: "Tổng quan lớp cố vấn",
        href: "/advisor",
        icon: "layout-dashboard",
        description: "Thống kê sinh viên, hồ sơ chờ sơ duyệt và cảnh báo mở",
        available: true,
      },
      {
        label: "Sơ duyệt một cửa",
        href: "/advisor/requests",
        icon: "file-check",
        description: "Xác nhận các thủ tục yêu cầu ý kiến cố vấn học tập",
        available: false,
        phaseTag: "GĐ 3",
      },
      {
        label: "Xác minh NCKH",
        href: "/advisor/achievements",
        icon: "award",
        description: "Kiểm duyệt minh chứng NCKH, giải thưởng và thực tập",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Cảnh báo sớm học vụ",
        href: "/advisor/alerts",
        icon: "alert-triangle",
        description: "Phân loại 3 mức độ rủi ro và ghi nhận biên bản tư vấn",
        available: false,
        phaseTag: "GĐ 5",
      },
    ],
  },
  STAFF: {
    role: "STAFF",
    portalTitle: "Cổng Chuyên viên",
    portalSubtitle: "Tiếp nhận, thẩm định một cửa, cấp PDF/QR và quản lý học vụ",
    basePath: "/staff",
    items: [
      {
        label: "Bàn làm việc",
        href: "/staff",
        icon: "layout-dashboard",
        description: "Hàng đợi SLA, danh mục thủ tục và tin nghề nghiệp",
        available: true,
      },
      {
        label: "Hàng đợi một cửa",
        href: "/staff/requests",
        icon: "file-check",
        description: "Thẩm định hồ sơ, yêu cầu bổ sung và phát hành PDF/QR",
        available: false,
        phaseTag: "GĐ 3",
      },
      {
        label: "Quản lý học vụ",
        href: "/staff/academics",
        icon: "graduation-cap",
        description: "Cập nhật bảng điểm học kỳ và tỷ lệ chuyên cần",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Duyệt NCKH & Chứng chỉ",
        href: "/staff/achievements",
        icon: "award",
        description: "Xác minh thành tích và tính điểm năng lực số",
        available: false,
        phaseTag: "GĐ 4",
      },
      {
        label: "Cơ hội nghề nghiệp",
        href: "/staff/opportunities",
        icon: "briefcase",
        description: "Đăng tải tin thực tập/việc làm gắn trục năng lực mục tiêu",
        available: false,
        phaseTag: "GĐ 4",
      },
    ],
  },
  ORG_ADMIN: {
    role: "ORG_ADMIN",
    portalTitle: "Quản trị Tổ chức",
    portalSubtitle: "Cấu hình White-Label, danh mục đào tạo và báo cáo điều hành",
    basePath: "/admin",
    items: [
      {
        label: "Tổng quan điều hành",
        href: "/admin",
        icon: "layout-dashboard",
        description: "Tổng hợp tổ chức, nhận diện thương hiệu và chỉ số nền tảng",
        available: true,
      },
      {
        label: "Thương hiệu & Quy chế",
        href: "/admin/settings",
        icon: "settings",
        description: "Tùy biến màu chủ đạo, logo, thể thức PDF, SLA và ngưỡng cảnh báo",
        available: false,
        phaseTag: "GĐ 2",
      },
      {
        label: "Khoa & Đơn vị",
        href: "/admin/departments",
        icon: "building",
        description: "Danh mục khoa, viện và bộ môn trực thuộc",
        available: false,
        phaseTag: "GĐ 2",
      },
      {
        label: "Lớp & Cố vấn",
        href: "/admin/classes",
        icon: "users",
        description: "Quản lý lớp hành chính và phân công cố vấn học tập",
        available: false,
        phaseTag: "GĐ 2",
      },
      {
        label: "Học kỳ & Học phần",
        href: "/admin/courses",
        icon: "book-open",
        description: "Học kỳ đào tạo và ánh xạ học phần vào 5 trục năng lực",
        available: false,
        phaseTag: "GĐ 2",
      },
      {
        label: "Danh mục thủ tục",
        href: "/admin/procedures",
        icon: "clipboard-list",
        description: "Thiết lập quy trình một cửa, SLA và lệ phí",
        available: false,
        phaseTag: "GĐ 3",
      },
      {
        label: "Người dùng & Phân quyền",
        href: "/admin/users",
        icon: "shield",
        description: "Quản lý tài khoản trong phạm vi tổ chức",
        available: false,
        phaseTag: "GĐ 2",
      },
    ],
  },
  SUPER_ADMIN: {
    role: "SUPER_ADMIN",
    portalTitle: "Quản trị Hệ thống",
    portalSubtitle: "Điều phối nền tảng AcadeOS Multi-Tenant toàn hệ thống",
    basePath: "/super-admin",
    items: [
      {
        label: "Tổng quan nền tảng",
        href: "/super-admin",
        icon: "layout-dashboard",
        description: "Giám sát toàn bộ tổ chức và trạng thái vận hành Multi-Tenant",
        available: true,
      },
      {
        label: "Quản lý Tổ chức",
        href: "/super-admin/organizations",
        icon: "building",
        description: "Khởi tạo tổ chức mới, cấu hình tên miền và cấp ORG_ADMIN",
        available: false,
        phaseTag: "GĐ 2",
      },
    ],
  },
};