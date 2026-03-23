import React from 'react';
import './modal.scss';

export default function PriceSummary({ addOnDetails, totalPrice }: any) {
  return (
    <div className='plan-includes-table'>
      <h2>Price Summary</h2>
      {addOnDetails?.map((item: any) => {
        return (
          <div className='plan-include-row'>
            <div className='row-left'>
              <span>{item.name}</span>
              <span>{item.value}</span>
            </div>
            <div className='item-price'>${item.price && <div className='row-right'>{item.price}</div>}</div>
          </div>
        );
      })}
      <div className='plan-include-price'>
        <div className='row-left'>Total</div>
        {addOnDetails && <div className='row-right'>${totalPrice}</div>}
      </div>
    </div>
  );
}
