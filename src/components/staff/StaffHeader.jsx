import { Button, Modal, Switch } from "antd";
import CreateStaff from "./CreateStaff";
import { useState } from "react";
import AddStaff from "./AddStaff";
import { TeamOutlined, UserAddOutlined } from "@ant-design/icons";
import { ArchiveViewTabs } from "../common/ArchiveViewTabs";

const StaffHeader = ({ currentPageSize, currentPage, fetchStaffByHotel, isDeleted, setIsDeleted }) => {

    const [isShowCreateStaff, setIsShowCreateStaff] = useState(false);
    const [isAddUser, setIsAddUser] = useState(false);



    return (
        <div>
            <div className="flex flex-row items-center justify-between mb-3">
                <h2 className="text-2xl font-bold text-slate-800 m-0">Danh sách nhân viên</h2>
                {!isDeleted && (
                    <Button type="primary" icon={<UserAddOutlined />} onClick={() => setIsShowCreateStaff(true)}>
                        Thêm nhân viên
                    </Button>
                )}
            </div>
            <ArchiveViewTabs
                isArchived={isDeleted}
                onChange={(archived) => setIsDeleted(archived)}
                activeLabel="Đang làm việc"
                archivedLabel="Đã nghỉ việc (Lưu trữ)"
                activeIcon={<TeamOutlined />}
            />
            <Modal
                title="Thông Tin Nhân Viên"
                open={isShowCreateStaff}
                onCancel={() => setIsShowCreateStaff(false)}
                footer={null}
            >
                <div className="mb-5">
                    <Switch checked={isAddUser} onChange={(checked) => setIsAddUser(checked)} />
                    <label className="ml-2">{isAddUser ? "Thêm tài khoản nhân viên" : "Tạo mới nhân viên"}</label>
                </div>
                {
                    isAddUser ?
                        (
                            <>
                                <AddStaff
                                    fetchStaffByHotel={fetchStaffByHotel}
                                    currentPageSize={currentPageSize}
                                    currentPage={currentPage}
                                    setIsShowCreateStaff={setIsShowCreateStaff}
                                />
                            </>
                        )
                        :
                        (
                            <>
                                <CreateStaff
                                    fetchStaffByHotel={fetchStaffByHotel}
                                    currentPageSize={currentPageSize}
                                    currentPage={currentPage}
                                    setIsShowCreateStaff={setIsShowCreateStaff}
                                    isDeleted={isDeleted}
                                    setIsDeleted={setIsDeleted}
                                />
                            </>

                        )
                }
            </Modal>
        </div>);
}

export default StaffHeader;