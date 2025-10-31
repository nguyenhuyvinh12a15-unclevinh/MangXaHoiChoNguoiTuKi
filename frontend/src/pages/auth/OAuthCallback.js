import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import notificationService from "../../services/notificationService";

const OAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUserFromToken } = useAuth();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      const token = searchParams.get("token");
      const provider = searchParams.get("provider");

      if (!token) {
        notificationService.error({
          title: "Đăng nhập thất bại",
          text: "Không nhận được token từ nhà cung cấp OAuth",
        });
        navigate("/login");
        return;
      }

      try {
        // Lưu token vào localStorage
        localStorage.setItem("token", token);

        // Lấy thông tin user từ token
        await setUserFromToken(token);

        notificationService.success({
          title: "Đăng nhập thành công!",
          text: provider === "google" ? "Chào mừng bạn từ Google!" : "Chào mừng bạn từ Facebook!",
          timer: 3000,
          showConfirmButton: false,
        });

        // Redirect về trang chủ
        navigate("/");
      } catch (error) {
        console.error("OAuth callback error:", error);
        notificationService.error({
          title: "Lỗi xác thực",
          text: "Không thể xác thực thông tin OAuth",
        });
        navigate("/login");
      }
    };

    handleOAuthCallback();
  }, [searchParams, navigate, setUserFromToken]);

  return (
    <div className="container d-flex justify-content-center align-items-center vh-100">
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p>Đang xử lý đăng nhập...</p>
      </div>
    </div>
  );
};

export default OAuthCallback;

