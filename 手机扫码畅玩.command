#!/bin/zsh
cd -- "${0:A:h}" || exit 1
/usr/bin/python3 src/phone.py
if [[ $? != 0 ]]; then
  read -k 1 '?请按任意键关闭…'
fi
