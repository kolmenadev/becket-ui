"use strict";
// style-check keep: the converter's contract, a global the card's mount script reads
var __dsPreview = {
  default: { title: 'Forms/Field' },
  Invalid: () => React.createElement(window.Becket.Field, { invalid: true }, React.createElement(window.Becket.FieldLabel, null, 'Email')),
  Required: () => React.createElement(window.Becket.Field, { required: true }, React.createElement(window.Becket.FieldLabel, null, 'Email')),
};
