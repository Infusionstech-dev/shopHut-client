import Breadcrumbs from '@/components/common/Breadcrumbs';
import React from 'react';
import { NAME } from '@/constant/apiEndpoint';

const page = () => {
    return (
        <div className='mini-container refund-policy-container'>
            <Breadcrumbs title={'Refund Policy'} />

            <div className='refund-policy-inner-container'>
                <h4>Return­­­­ Policy:</h4>
                <p>
                    1) Within seven days of the delivery date, please use the {NAME} app or website to initiate a return request if your product is incomplete, wrong, damaged, or defective. (If theres a refund for your merchandise.) <br />
                    2) If problems with mobile phones and electronic goods occur after use or after the return policy time, it is advised to check if the device is covered by the sellers warranty or the manufacturers warranty. <br />
                    3) A shift of perspective is acceptable in some situations. For further information, see the Return Policy per Category section below.
                </p>
                <div>
                    <p>
                        <strong>Legitimate Reasons for Initiating a Return</strong>
                    </p>
                    <p>Change of Mind: If you wish to return an item due to a change of mind, we facilitate such requests within the specified timeframe, abiding by the conditions outlined in our Return Policy. <br />
                        Faulty or malfunctioning: (for example, physically broken or destroyed) or faulty (for example, unable to turn on).<br />
                        Incomplete Order: (products and/or accessories are missing, for example).
                        Shipped incorrect item: (e.g., incorrect product, size, or color, fake item, or expired).
                        Not up to par The products quality delivery does not correspond with its description or image (i.e., it is not what was advertised).<br />
                        Incorrect Color/Size: The goods is delivered in an incorrect size, for example.

                    </p>
                </div>
                <div>
                    <p>
                        <strong>Return Policy Category Wise                         </strong>
                    </p>
                    <p>For a comprehensive list of returnable & non-returnable items, please refer to the provided information.
                    </p>
                </div>
                <div>
                    <p>
                        <strong>Phones & Accessories
                        </strong>
                    </p>
                    <p>
                        Cell phones, tablets, chargers and batteries, headsets and earphones, and accessories for smartphones and tablets <br />
                        Refunds and returns are not eligible for changes of heart. <br />
                        In the event that the item is incomplete, erroneous, damaged, or defective upon receipt, {NAME} will determine whether to give a refund. <br />
                        Note: Used products cannot be returned to us. If your mobile phone is dead when it arrives (i.e., doesnt come on at all), you can submit a return request straight to {NAME}. In the event that the smartphone has previously been set up, <br />
                        For information about the manufacturers warranty, please get in touch with the seller or brand warranty provider directly.<br />
                        A mobile phone is deemed operational after a SIM card is inserted or after it is Wi-Fi linked to the internet.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>Fashion & Lifestyle
                        </strong>
                    </p>
                    <p>
                        Clothes, Accessories, Sunglasses, Shoes, and Apparel <br />
                        Returns and refunds are accepted for changes of heart.<br />
                        In the event that the item is incomplete, erroneous, damaged, or defective upon receipt, {NAME} will determine whether to give a refund. Items need to be in original tags, unwashed, unworn, and undamaged. Any used items will be refused and sent back to the buyers.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>Household Electronics & Appliances
                        </strong>
                    </p>
                    <p>
                        Returns and refunds are not accepted for changes of heart. picknpick will determine whether to offer a refund if the item is incomplete, inaccurate, damaged, or defective.
                        Note: Please verify if the item is covered under seller or brand warranty for concerns pertaining to the gadget after usage or the expiration of the return policy term.
                    </p>
                </div>

                <div>
                    <p>
                        <strong>Beauty & Health
                        </strong>
                    </p>
                    <p>
                        Accessories for Bath & Body, Personal Care & Health, Fragrance, Moisturizers, Creams, Scrubs, Oils, Shapewear, and Food Supplements
                        Refunds and returns are not available for changes of heart.
                        A refund will be given in accordance with {NAME}&apos;s evaluation if the item is broken, flawed, inaccurate, or incomplete when it is received. <br />
                        Note: Please verify if the item is covered under seller or brand warranty for concerns pertaining to the gadget after usage or the expiration of the return policy term. </p>
                </div>
            </div>
        </div>
    );
};

export default page;