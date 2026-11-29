import CenterLayout from "@/components/common/CenterLayout";
import Image from "next/image";

const Loading = () => {
    return (
        <CenterLayout>
            <div className="root-loader">
                <Image
                    src="/icon/loader.svg"
                    alt="spinner"
                    width={40}
                    height={40}
                />
            </div>
        </CenterLayout>
    );
};

export default Loading;
