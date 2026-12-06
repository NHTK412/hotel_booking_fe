import { App, Button, DatePicker, Image, Input, Select, Spin, Upload } from "antd";
import { useContext, useEffect, useState } from "react";
import { updateUserInfo } from "../services/UserService";
import { EditOutlined, UploadOutlined } from "@ant-design/icons";
import { globalContext } from "../context/GlobalContext";
import { uploadFile } from "../services/UploadFileService";
import dayjs from "../config/DayjsConfig";
import { extractErrorMessage } from "../types/api";

const GENDER_OPTIONS = [
  { value: "MALE", label: "Nam" },
  { value: "FEMALE", label: "Nữ" },
  { value: "OTHER", label: "Khác" },
];

const normalizeGender = (raw) => {
  if (!raw) return "OTHER";
  const found = GENDER_OPTIONS.find(
    (opt) => opt.value === String(raw).toUpperCase() || opt.label === raw
  );
  return found ? found.value : "OTHER";
};

const UserInfo = () => {
  const { notification } = App.useApp();
  const { userInfo, setUserInfo } = useContext(globalContext);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("OTHER");
  const [birthday, setBirthday] = useState(null);
  const [address, setAddress] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null);

  const [isLoadingUpdate, setIsLoadingUpdate] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  useEffect(() => {
    setName(userInfo?.name || "");
    setEmail(userInfo?.email || "");
    setPhone(userInfo?.phone || "");
    setGender(normalizeGender(userInfo?.gender));
    setBirthday(userInfo?.birthday || null);
    setAddress(userInfo?.address || "");
  }, [userInfo]);

  // Quản lý vòng đời ObjectURL để chống rò rỉ bộ nhớ (BUG-FE-10)
  useEffect(() => {
    if (!avatar?.originFileObj) {
      setAvatarPreviewUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(avatar.originFileObj);
    setAvatarPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [avatar]);

  const handleAvatarChange = ({ fileList }) => {
    setAvatar(fileList[0] || null);
  };

  const handleUpdateUserInfo = async () => {
    try {
      setIsLoadingUpdate(true);

      // Giữ nguyên avatar cũ nếu người dùng không tải ảnh mới (chống mất avatar)
      let avatarUrl = userInfo?.avatarUrl || undefined;
      if (avatar?.originFileObj) {
        const uploadResult = await uploadFile(avatar.originFileObj, "avatars");
        avatarUrl = uploadResult?.objectKey || uploadResult?.url || uploadResult?.filePath;
      }

      const data = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        gender: normalizeGender(gender),
        birthday: birthday || null,
        address: address.trim(),
        ...(avatarUrl ? { avatarUrl } : {}),
      };

      const response = await updateUserInfo(data);
      setIsEdit(false);
      setAvatar(null);
      setUserInfo(response?.data || response);
      notification.success({
        message: "Cập nhật thông tin thành công",
      });
    } catch (error) {
      notification.error({
        message: "Cập nhật thông tin thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setIsLoadingUpdate(false);
    }
  };

  return (
    <Spin spinning={isLoadingUpdate} tip="Đang cập nhật...">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            Thông Tin Người Dùng
            <span className="text-xl text-gray-500 ml-2">#{userInfo?.id}</span>
          </h2>

          {isEdit ? (
            <div className="flex gap-2">
              <Button type="primary" onClick={handleUpdateUserInfo}>
                Lưu
              </Button>
              <Button
                onClick={() => {
                  setBirthday(userInfo?.birthday || null);
                  setAvatar(null);
                  setIsEdit(false);
                }}
              >
                Hủy
              </Button>
            </div>
          ) : (
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => {
                setAvatar(null);
                setIsEdit(true);
              }}
            >
              Chỉnh sửa
            </Button>
          )}
        </div>

        <div className="flex gap-6">
          <div className="flex-shrink-0 mr-15 flex flex-col items-center gap-4">
            <Image
              width={200}
              src={isEdit && avatarPreviewUrl ? avatarPreviewUrl : userInfo?.avatarUrl}
              className="rounded-xl object-cover"
              fallback="https://placehold.co/200x250?text=No+Image"
            />

            {isEdit && (
              <Upload
                beforeUpload={() => false}
                onChange={handleAvatarChange}
                showUploadList={false}
                accept="image/jpeg,image/png,image/webp"
                maxCount={1}
              >
                <Button icon={<UploadOutlined />}>Tải ảnh lên (MinIO)</Button>
              </Upload>
            )}
          </div>

          <div className="flex-1 grid grid-cols-2 gap-x-8 gap-y-4 text-sm items-center">
            <div>
              <p className="text-gray-500 mb-3">Họ và tên</p>
              <Input
                variant={isEdit ? "outlined" : "borderless"}
                disabled={!isEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={!isEdit ? { paddingLeft: 0 } : {}}
              />
            </div>

            <div>
              <p className="text-gray-500 mb-3">Email</p>
              <Input
                variant={isEdit ? "outlined" : "borderless"}
                disabled={!isEdit}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={!isEdit ? { paddingLeft: 0 } : {}}
              />
            </div>

            <div>
              <p className="text-gray-500 mb-3">Giới tính</p>
              <Select
                options={GENDER_OPTIONS}
                value={gender}
                onChange={(value) => setGender(value)}
                disabled={!isEdit}
                variant={isEdit ? "outlined" : "borderless"}
                style={{ width: "100%" }}
                placeholder="Chọn giới tính"
              />
            </div>

            <div>
              <p className="text-gray-500 mb-1">Ngày sinh</p>
              <DatePicker
                disabled={!isEdit}
                value={birthday && dayjs(birthday).isValid() ? dayjs(birthday) : null}
                format="DD-MM-YYYY"
                placeholder={isEdit ? "Chọn ngày sinh" : "Chưa cập nhật"}
                onChange={(date) => {
                  if (date && date.isValid()) {
                    const iso =
                      typeof date.tz === "function"
                        ? date.tz("UTC", true).toISOString()
                        : date.toISOString();
                    setBirthday(iso);
                  } else {
                    setBirthday(null);
                  }
                }}
                style={!isEdit ? { paddingLeft: 0, width: "100%" } : { width: "100%" }}
              />
            </div>

            <div>
              <p className="text-gray-500">Số điện thoại</p>
              <Input
                variant={isEdit ? "outlined" : "borderless"}
                disabled={!isEdit}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={!isEdit ? { paddingLeft: 0 } : {}}
              />
            </div>

            <div>
              <p className="text-gray-500">Địa chỉ</p>
              <Input
                variant={isEdit ? "outlined" : "borderless"}
                disabled={!isEdit}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={!isEdit ? { paddingLeft: 0 } : {}}
              />
            </div>
          </div>
        </div>
      </div>
    </Spin>
  );
};

export default UserInfo;
