const crypto = require('crypto');

const sha512 = (s) => crypto.createHash('sha512').update(s).digest('hex');

// Forward hash posted with the checkout form:
// key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt
function forwardHash({ key, txnid, amount, productinfo, firstname, email, udf1 = '', udf2 = '', udf3 = '', udf4 = '', udf5 = '' }, salt) {
  return sha512(
    [key, txnid, amount, productinfo, firstname, email, udf1, udf2, udf3, udf4, udf5, '', '', '', '', '', salt].join('|')
  );
}

// Reverse hash Easebuzz sends back on the response:
// salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
function reverseHash({ key, txnid, amount, productinfo, firstname, email, status, udf1 = '', udf2 = '', udf3 = '', udf4 = '', udf5 = '' }, salt) {
  return sha512(
    [salt, status, '', '', '', '', '', udf5, udf4, udf3, udf2, udf1, email, firstname, productinfo, amount, txnid, key].join('|')
  );
}

function verifyResponseHash(params, salt) {
  if (!params.hash) return false;
  const expected = reverseHash(
    {
      key: params.key,
      txnid: params.txnid,
      amount: params.amount,
      productinfo: params.productinfo,
      firstname: params.firstname,
      email: params.email,
      status: params.status,
      udf1: params.udf1 || '',
      udf2: params.udf2 || '',
      udf3: params.udf3 || '',
      udf4: params.udf4 || '',
      udf5: params.udf5 || '',
    },
    salt
  );
  return expected === String(params.hash).toLowerCase();
}

module.exports = { forwardHash, reverseHash, verifyResponseHash };
