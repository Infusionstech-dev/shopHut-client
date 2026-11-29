import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import { NAME, URL_NAME } from '@/constant/apiEndpoint';
import Link from 'next/link';

const page = () => {
    return (
        <div className='mini-container refund-policy-container'>
            <Breadcrumbs title={'Privacy Policy'} />

            <div className='refund-policy-inner-container'>
                <h4>Privacy Policy                </h4>
                <p>
                    Effective Date: 13-06-24
                    <br />
                    <br />
                    This Privacy Policy describes how {NAME} collects, uses, and discloses information about you when you use our website, {URL_NAME} and the services offered through the site (the Services). By accessing or using the Site or Services, you agree to this Privacy Policy.
                </p>
                <div>
                    <p>
                        <strong>1. Information We Collect                        </strong>
                    </p>
                    <p>Personal Information**: When you use our site or services, we may collect personal information such as your name, email address, shipping address, billing information, and phone number.  <br />
                        Usage Information**: We automatically collect information about how you interact with our site and services, such as your IP address, browser type, operating system, pages viewed, and the referring website.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>2. Use of Information
                        </strong>
                    </p>
                    <p>
                        We may use the information we collect for various purposes, including: <br />
                        providing and improving our Services;<br />
                        processing and fulfilling orders;
                        <br />
                        communicating with you about your account and orders;
                        <br />
                        personalizing your experience on our Site;
                        <br />
                        analyzing trends and user behavior;
                        <br />
                        protecting against fraud and unauthorized transactions.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>3. Disclosure of Information
                        </strong>
                    </p>
                    <p>We may share your information with third parties in the following circumstances: <br />
                        with service providers who assist us in providing the Services;
                        <br />
                        with third-party vendors for marketing and advertising purposes;
                        <br />
                        in response to a subpoena, court order, or other legal request;
                        <br />
                        to protect our rights, property, or safety, or the rights, property, or safety of others.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>4. Your Choices
                        </strong>
                    </p>
                    <p>
                        You may choose not to provide certain information, but this may limit your ability to use certain features of the Site or Services. <br />
                        You may opt out of receiving promotional communications from us by following the instructions in those communications or by contacting us directly.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>5. Security
                        </strong>
                    </p>
                    <p>
                        We take reasonable measures to protect your information from unauthorized access, use, or disclosure.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>6. Children’s Privacy:
                        </strong>
                    </p>
                    <p>
                        Our Site and Services are not directed to children under the age of 13, and we do not knowingly collect personal information from children under 13.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>7. Changes to this Privacy Policy:
                        </strong>
                    </p>
                    <p>
                        We may update this Privacy Policy from time to time. Any changes will be posted on this page, and the effective date will be updated accordingly.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>8. Contact Us
                        </strong>
                    </p>
                    <p>
                        If you have any questions or concerns about this Privacy Policy, please contact us through our <Link href='/page/contact'>Contact page</Link>. <br /><br />
                        This is a basic template and should be customized to fit the specific needs and practices of your e-commerce website. Its also advisable to have legal counsel review your Privacy Policy to ensure compliance with applicable laws and regulations.
                    </p>
                </div>

            </div>
        </div>
    );
};

export default page;